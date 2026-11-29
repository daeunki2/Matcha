import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../../services/auth/auth.service';
import { NotificationService } from '../../../shared/services/notification.service';
import { MainLayout } from './main-layout';

describe('MainLayout', () => {
  let component: MainLayout;
  let fixture: ComponentFixture<MainLayout>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MainLayout],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            user: () => ({ username: 'matcha-user' }),
            logout: () => of(undefined),
          },
        },
        { provide: NotificationService, useValue: { showError: () => {} } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MainLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the app navigation, account action, and legal footer', () => {
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector('.brand-button')?.textContent?.trim()).toBe('Matcha Demo');
    expect(element.querySelector('a[href="/my_profile"]')?.textContent).toContain('matcha-user');
    expect(element.querySelector('a[href="/map"]')?.textContent).toContain('Map');
    expect(element.querySelector('a[href="/messages"]')?.textContent).toContain('Messages');
    expect(element.querySelector('.logout-button')?.textContent?.trim()).toBe('Log out');
    expect(element.querySelector('footer')?.textContent).toContain('Legal information');
  });

  it('logs a notification click without navigating to messages', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate');
    const notificationButton: HTMLButtonElement =
      fixture.nativeElement.querySelector('.notification-button');

    notificationButton.click();

    expect(notificationButton.tagName).toBe('BUTTON');
    expect(logSpy).toHaveBeenCalledWith('Notifications clicked');
    expect(navigateSpy).not.toHaveBeenCalled();
    logSpy.mockRestore();
  });
});
