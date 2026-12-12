# Consent-Based Device Switching

## Behavior

- Login initiation continues to use the normal OTP flow. When the backend
  returns `ALREADY_LOGGED_IN`, the login page opens a responsive consent drawer.
- The customer can dismiss the drawer and remain on the login page, or consent
  to switch the active session to this device.
- The drawer can be dismissed with its close button, Cancel, Escape, a click on
  the backdrop, or a downward swipe on the mobile drag handle. Dismissal is
  disabled while the switch request is pending.
- The consent action calls `POST /auth/login/switch` under the configured API
  version and sends the full international phone number with `consent: true`.
- On success, the login page routes to OTP verification with the login flow,
  phone details, and resend timer data from the response. The verification
  page receives `consentedForSessionSwitch: true` in router state.
- If the backend returns `OTP_ALREADY_SENT`, the customer can still continue to
  OTP verification and receives an informational toast.
- Other switch failures show a toast and leave the customer on the login page.

## UI and implementation

- Drawer: `src/components/ConsentBasedDeviceSwitchingDrawer.jsx`
- Login integration and OTP navigation: `src/pages/auth/Login.jsx`
- API function: `src/api/auth.js`
- Endpoint constant: `src/utils/constants.js`
- React Query mutation: `src/hooks/mutation/useConsentBasedDeviceSwitching.js`

The backend remains responsible for enforcing the single active session and
invalidating the previous session after explicit consent.
