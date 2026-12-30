import { Injectable, signal } from "@angular/core";

export interface AppNotification {
  id: number;
  kind: 'success' | 'error' | 'info' | 'warning';
  message: string;
  dismissCallback: ReturnType<typeof setTimeout> | null;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private nextId = 0;
  private readonly _notifications = signal<AppNotification[]>([]);
  public readonly notifications = this._notifications.asReadonly();

  public showSuccess(message: string, durationMs = 3000): void {
    this.add('success', message, durationMs);
  }

  public showError(message: string, durationMs = 3000): void {
    this.add('error', message, durationMs);
  }

  public showInfo(message: string, durationMs = 3000): void {
    this.add('info', message, durationMs);
  }

  public showWarning(message: string, durationMs = 3000): void {
    this.add('warning', message, durationMs);
  }

  public dismiss(id: number): void {
    const notification = this.notifications().find((notif) => notif.id === id);
    const timer = notification?.dismissCallback;
    if (timer) {
      clearTimeout(timer);
    }

    this._notifications.update(notifications => notifications.filter(notification => notification.id !== id));
  }

  private add(kind: AppNotification['kind'], message: string, durationMs: number): void {
    const id = this.nextId++;
    this._notifications.update(notifications => [
      ...notifications,
      { id, kind, message, dismissCallback: durationMs > 0 ? setTimeout(() => this.dismiss(id), durationMs) : null }
    ]);
  }
}