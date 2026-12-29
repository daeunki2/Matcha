import { Component, DestroyRef, InputSignal, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { concatMap, of } from 'rxjs';
import { ProfilePhoto, ProfileService } from '../../../services/profile/profile.service';
import { NotificationService } from '../../../shared/services/notification.service';

const MAX_PHOTOS = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 4096;
const OUTPUT_SIZE = 1024;

@Component({
  selector: 'app-profile-picture',
  styleUrl: './profile-picture.scss',
  templateUrl: './profile-picture.html',
})
export class ProfilePicture {
  readonly initial: InputSignal<string> = input.required<string>();

  private readonly profileService = inject(ProfileService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private selectedImage: HTMLImageElement | null = null;
  private pendingImageUrl: string | null = null;
  private imageLoadId = 0;
  private rotation = 0;

  protected readonly photos = signal<ProfilePhoto[]>([]);
  protected readonly primaryPhoto = computed(() => this.photos().find(photo => photo.isPrimary) ?? null);
  protected readonly loading = signal(true);
  protected readonly uploading = signal(false);
  protected readonly previewUrl = signal<string | null>(null);
  protected readonly zoom = signal(1);
  protected readonly cropX = signal(0.5);
  protected readonly cropY = signal(0.5);
  protected readonly maxPhotos = MAX_PHOTOS;

  constructor() {
    this.profileService.getPhotos().pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: photos => {
        this.photos.set(photos);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notificationService.showError('Unable to load your profile photos.');
      },
    });

    this.destroyRef.onDestroy(() => this.clearEditor());
  }

  protected onFileSelected(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    const file = target.files?.[0];
    target.value = '';
    if (!file) {
      return;
    }

    if (!this.isSupportedImage(file)) {
      this.notificationService.showError('Choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      this.notificationService.showError('The selected image must be 5 MiB or smaller.');
      return;
    }

    this.clearEditor();
    this.loadImage(file);
  }

  /**
   * Rotates the selected image by a quarter turn and refreshes the crop preview.
   * @param degrees Rotation amount in degrees; only quarter turns are expected.
   */
  protected rotateImage(degrees: number): void {
    this.rotation = (this.rotation + degrees + 360) % 360;
    this.renderPreview();
  }

  protected updateZoom(event: Event): void {
    const value = this.rangeValue(event);
    if (value !== null) {
      this.zoom.set(value);
      this.renderPreview();
    }
  }

  protected updateCropX(event: Event): void {
    const value = this.rangeValue(event);
    if (value !== null) {
      this.cropX.set(value);
      this.renderPreview();
    }
  }

  protected updateCropY(event: Event): void {
    const value = this.rangeValue(event);
    if (value !== null) {
      this.cropY.set(value);
      this.renderPreview();
    }
  }

  protected cancelSelection(): void {
    this.clearEditor();
  }

  protected cropAndUpload(): void {
    if (this.uploading()) {
      return;
    }

    const croppedImage = this.cropImage(OUTPUT_SIZE);
    if (!croppedImage) {
      this.notificationService.showError('Unable to crop the selected image.');
      return;
    }

    this.uploading.set(true);
    croppedImage.toBlob(blob => {
      if (!blob) {
        this.uploading.set(false);
        this.notificationService.showError('Unable to prepare the cropped image.');
        return;
      }
      if (blob.size > MAX_IMAGE_BYTES) {
        this.uploading.set(false);
        this.notificationService.showError('The cropped image must be 5 MiB or smaller.');
        return;
      }

      const file = new File([blob], 'profile-photo.jpg', { type: 'image/jpeg' });
      this.profileService.uploadPhoto(file).pipe(
        concatMap(photo => (
          photo.isPrimary || this.photos().some(existing => existing.isPrimary)
            ? of(photo)
            : this.profileService.setPrimaryPhoto(photo.id)
        )),
        takeUntilDestroyed(this.destroyRef)
      ).subscribe({
        next: photo => {
          this.upsertPhoto(photo);
          this.uploading.set(false);
          this.clearEditor();
          this.notificationService.showSuccess('Profile photo uploaded successfully.');
        },
        error: () => {
          this.uploading.set(false);
          this.notificationService.showError('Unable to upload the profile photo.');
        },
      });
    }, 'image/jpeg', 0.88);
  }

  protected setPrimary(photo: ProfilePhoto): void {
    if (photo.isPrimary || this.uploading()) {
      return;
    }

    this.uploading.set(true);
    this.profileService.setPrimaryPhoto(photo.id).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: updatedPhoto => {
        this.upsertPhoto(updatedPhoto);
        this.uploading.set(false);
        this.notificationService.showSuccess('Primary profile photo updated.');
      },
      error: () => {
        this.uploading.set(false);
        this.notificationService.showError('Unable to update the primary profile photo.');
      },
    });
  }

  private isSupportedImage(file: File): boolean {
    return ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
  }

  private loadImage(file: File): void {
    const loadId = this.imageLoadId;
    const imageUrl = URL.createObjectURL(file);
    const image = new Image();
    this.pendingImageUrl = imageUrl;

    image.onload = () => {
      URL.revokeObjectURL(imageUrl);
      if (loadId !== this.imageLoadId) {
        return;
      }
      this.pendingImageUrl = null;

      if (image.naturalWidth > MAX_IMAGE_DIMENSION || image.naturalHeight > MAX_IMAGE_DIMENSION) {
        this.notificationService.showError('Image dimensions must be 4096 pixels or smaller.');
        return;
      }

      this.selectedImage = image;
      this.renderPreview();
    };

    image.onerror = () => {
      URL.revokeObjectURL(imageUrl);
      if (loadId === this.imageLoadId) {
        this.pendingImageUrl = null;
        this.notificationService.showError('The selected image could not be opened.');
      }
    };
    image.src = imageUrl;
  }

  private rangeValue(event: Event): number | null {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return null;
    }

    const value = Number(target.value);
    return Number.isFinite(value) ? value : null;
  }

  private renderPreview(): void {
    const canvas = this.cropImage(320);
    this.previewUrl.set(canvas?.toDataURL('image/jpeg', 0.82) ?? null);
  }

  /**
   * Rotates the selected source and returns a square crop as a JPEG-ready canvas.
   * Crop position is selected with the horizontal and vertical controls.
   * @param outputSize Width and height of the resulting square canvas.
   */
  private cropImage(outputSize: number): HTMLCanvasElement | null {
    if (!this.selectedImage) {
      return null;
    }

    const rotated = this.drawRotatedImage(this.selectedImage);
    if (!rotated) {
      return null;
    }

    const side = Math.min(rotated.width, rotated.height) / this.zoom();
    const left = (rotated.width - side) * this.cropX();
    const top = (rotated.height - side) * this.cropY();
    const canvas = document.createElement('canvas');
    canvas.width = outputSize;
    canvas.height = outputSize;

    const context = canvas.getContext('2d');
    if (!context) {
      return null;
    }
    context.drawImage(rotated, left, top, side, side, 0, 0, outputSize, outputSize);
    return canvas;
  }

  private drawRotatedImage(image: HTMLImageElement): HTMLCanvasElement | null {
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const quarterTurn = this.rotation % 180 !== 0;
    const canvas = document.createElement('canvas');
    canvas.width = quarterTurn ? height : width;
    canvas.height = quarterTurn ? width : height;

    const context = canvas.getContext('2d');
    if (!context) {
      return null;
    }
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate(this.rotation * Math.PI / 180);
    context.drawImage(image, -width / 2, -height / 2);
    return canvas;
  }

  private upsertPhoto(photo: ProfilePhoto): void {
    this.photos.update(photos => [
      ...photos
        .filter(existing => existing.id !== photo.id)
        .map(existing => ({ ...existing, isPrimary: photo.isPrimary ? false : existing.isPrimary })),
      photo,
    ]);
  }

  private clearEditor(): void {
    this.imageLoadId += 1;
    if (this.pendingImageUrl) {
      URL.revokeObjectURL(this.pendingImageUrl);
      this.pendingImageUrl = null;
    }
    this.selectedImage = null;
    this.previewUrl.set(null);
    this.rotation = 0;
    this.zoom.set(1);
    this.cropX.set(0.5);
    this.cropY.set(0.5);
  }
}
