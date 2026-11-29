import { Routes } from "@angular/router";
import { authGuard } from "./services/auth/auth.guard";

const blankPage = () =>
  import("./features/shared/blank-page/blank-page").then((m) => m.BlankPage);

export const routes: Routes = [
  {
    path: "",
    redirectTo: "login",
    pathMatch: "full",
  },
  {
    path: "login",
    loadComponent: () =>
      import("./features/auth/login/login").then((m) => m.Login),
  },
  {
    path: "signup",
    loadComponent: () =>
      import("./features/auth/signup/signup").then((m) => m.Signup),
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./features/auth/email-check/email-check').then(m => m.EmailCheck)
  },
  {
    path: "forgot-password",
    loadComponent: () =>
      import("./features/auth/forgot-password/forgot-password").then((m) => m.ForgotPassword),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/new-password/new-password').then(m => m.NewPassword)
  },
  {
    path: "auth/callback",
    loadComponent: () =>
      import("./features/auth/oauth-callback/oauth-callback").then((m) => m.OAuthCallback),
  },
  {
    path: "legal",
    loadComponent: () =>
      import("./features/shared/legal-information/legal-information").then((m) => m.LegalInformation),
  },
  {
    path: "",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./features/shared/main-layout/main-layout").then((m) => m.MainLayout),
    children: [
      {
        path: "dashboard",
        loadComponent: () =>
          import("./features/dashboard/dashboard").then((m) => m.Dashboard),
      },
      {
        path: "complete_profile",
        redirectTo: "my_profile",
        pathMatch: "full",
      },
      {
        path: "my_profile",
        loadComponent: () =>
          import("./features/profile/complete-profile/complete-profile").then((m) => m.CompleteProfile),
      },
      {
        path: "map",
        loadComponent: blankPage,
      },
      {
        path: "messages",
        loadComponent: blankPage,
      },
    ],
  },
  {
    path: "**",
    redirectTo: "login",
  },
];
