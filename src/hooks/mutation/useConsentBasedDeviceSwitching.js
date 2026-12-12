import { useMutation } from "@tanstack/react-query";
import { consentBasedDeviceSwitching } from "@/api";

export const useConsentBasedDeviceSwitchingMutation = (options = {}) => {
  return useMutation({
    mutationFn: consentBasedDeviceSwitching,
    ...options, // allows override (onSuccess, onError etc.)
  });
};