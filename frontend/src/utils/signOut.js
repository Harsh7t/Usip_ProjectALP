import { aparAuthService } from '../services/aparAuth.service.js';
import { authService } from '../services/auth.service.js';

// Ends both sessions server-side, then does a full page load of the home page.
// Redux state is deliberately not reset first: re-rendering protected pages with a
// cleared user mid-sign-out is what left a blank white screen. The reload clears it anyway.
export async function signOutToHome() {
  try {
    await Promise.allSettled([aparAuthService.logout(), authService.logout()]);
  } finally {
    window.location.replace('/');
  }
}
