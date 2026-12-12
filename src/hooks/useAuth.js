import {
    useInitiateLoginMutation,
    useInitiateOnboardingMutation,
    useResendOtpMutation,
    useVerifyLoginOtpMutation,
    useVerifyOnboardingOtpMutation,
    useOnboardingMutation,
    useConsentBasedDeviceSwitchingMutation
} from "./mutation";
const useAuth = () => {
    const initiateLoginMutation = useInitiateLoginMutation();
    const initiateOnboardingMutation = useInitiateOnboardingMutation();
    const resendOtpMutation = useResendOtpMutation();
    const verifyLoginOtpMutation = useVerifyLoginOtpMutation();
    const verifyOnboardingOtpMutation = useVerifyOnboardingOtpMutation();
    const onboardingAndLoginMutation = useOnboardingMutation();
    const consentBasedDeviceSwitchingMutation = useConsentBasedDeviceSwitchingMutation();

    return { initiateLogin: initiateLoginMutation, initiateOnboarding: initiateOnboardingMutation, resendOtp: resendOtpMutation, verifyLogin: verifyLoginOtpMutation, verifyOnboarding: verifyOnboardingOtpMutation, onboardAndLogin: onboardingAndLoginMutation, consentBasedDeviceSwitching: consentBasedDeviceSwitchingMutation };
}

export { useAuth }
