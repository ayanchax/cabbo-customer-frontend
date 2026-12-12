import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { isPhoneNumberValid, sanitizePhoneNumber, APP } from "@/utils";
import { useToast, useGeography, useAuth, useAnalytics } from "@/hooks";
import {
  Disclaimer,
  LegalAgreementStatement,
  CountryFlag,
  ConsentBasedDeviceSwitchingDrawer,
} from "@/components";
import { ROUTES } from "@/utils";
import { isDevMode } from "@/api";
import { ANALYTICS_EVENTS } from "@/analytics";

const LOGIN_MESSAGES = {
  countryUnavailable:
    "We couldn't confirm your country right now. Please try again in a moment.",
  invalidPhone:
    "Please enter a valid 10-digit mobile number.",
  rateLimited:
    "You've requested OTPs a few times. Please wait a little before trying again.",
  otpSendFailed:
    "We couldn't send the OTP right now. Please try again in a moment.",
  generic:
    "Something didn't go through. Please try again in a moment.",
};

const Login = () => {
  const { initiateLogin, initiateOnboarding, consentBasedDeviceSwitching } = useAuth();
  const { showToast } = useToast();
  const { track } = useAnalytics();
  const inputRef = useRef(null);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const [isMdViewport, setIsMdViewport] = useState(false);
  const [showDeviceSwitchingDrawer, setShowDeviceSwitchingDrawer] = useState(false);
  const {
    serverGeo: selectedCountry, // Server geography is the source of truth for country selection to ensure correct phone code and validation rules. So, if there is a mismatch between client and server geographies, we will show a disclaimer message to user but we will still rely on server geography for phone number validation and formatting in the backend.
    isMismatch,
  } = useGeography();

  useEffect(() => {
    if (shake) {
      const timer = setTimeout(() => setShake(false), 250); // match animation duration
      return () => clearTimeout(timer);
    }
  }, [shake]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const updateViewport = () => setIsMdViewport(mediaQuery.matches);

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);

    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);
  const navigate = useNavigate();
  const handleOtpSuccess = (fullPhone, displayPhone, flow, resendTimerData, consentedForSessionSwitch=false) => {
    navigate(ROUTES.VERIFY, {
      state: {
        phone: fullPhone,
        displayPhone,
        flow,
        resendTimerData,
        consentedForSessionSwitch
      },
    });
  };

  const handleOnboarding = async (full_phone_number) => {
    try {
      const response = await initiateOnboarding.mutateAsync({
        phone_number: full_phone_number,
      });
      track(ANALYTICS_EVENTS.OTP_REQUESTED, {
        flow: "onboarding",
        country_code: selectedCountry?.country_code,
      });
      const resend_timer_data = {
        resend_after: response.data?.resend_interval_seconds || 60,
        last_sent_time: response.data?.last_sent_at || new Date().toISOString(),
      };
      handleOtpSuccess(
        full_phone_number,
        phone,
        "onboarding",
        resend_timer_data,
      );
    } catch (error) {
      const error_code = error?.response?.data?.error_code || null;
      if (isDevMode) {
        console.error("Onboarding initiation failed:", error);
      }
      if (error_code === "OTP_ALREADY_SENT") {
        track(ANALYTICS_EVENTS.OTP_REQUESTED, {
          flow: "onboarding",
          country_code: selectedCountry?.country_code,
          already_sent: true,
        });
        handleOtpSuccess(full_phone_number, phone, "onboarding");
        return;
      }
      track(ANALYTICS_EVENTS.OTP_REQUEST_FAILED, {
        flow: "onboarding",
        country_code: selectedCountry?.country_code,
        reason: error_code || "unexpected_error",
      });
      if(error_code ==="OTP_RATE_LIMITED"){
        showToast(LOGIN_MESSAGES.rateLimited, "error");
        return;
      }
      if (error_code ==="OTP_SEND_FAILED"){
        showToast(LOGIN_MESSAGES.otpSendFailed, "error");
        return;
      }
      
      showToast(LOGIN_MESSAGES.generic, "error");
    } finally {
      setShake(false);
    }
  };

  const handleSendOtp = async () => {
    if (!selectedCountry?.phone_code) {
      showToast(
        LOGIN_MESSAGES.countryUnavailable,
        "error",
      );
      track(ANALYTICS_EVENTS.OTP_REQUEST_FAILED, {
        flow: "login",
        reason: "country_unavailable",
      });
      return;
    }

    // 1. Sanitize FIRST
    const sanitizedLocal = sanitizePhoneNumber(
      phone,
      selectedCountry.phone_code,
    );

    // 2. Validate AFTER sanitization, now phone is in local format without country code, and we can show a generic error message for all countries as backend will validate per country rules.
    if (!sanitizedLocal || !isPhoneNumberValid(sanitizedLocal)) {
      setTimeout(() => setShake(true), 0);
      inputRef.current?.focus();
      setError("Enter a valid 10-digit phone number");
      track(ANALYTICS_EVENTS.OTP_REQUEST_FAILED, {
        flow: "login",
        country_code: selectedCountry?.country_code,
        reason: "invalid_phone",
      });
      return;
    }

    setError("");
    //Attach country code to the sanitized local phone number to get the full international format before sending to API.
    const fullPhone = `${selectedCountry.phone_code}${sanitizedLocal}`;
    
    try {
      const response = await initiateLogin.mutateAsync({
        phone_number: fullPhone,
      });
      track(ANALYTICS_EVENTS.OTP_REQUESTED, {
        flow: "login",
        country_code: selectedCountry?.country_code,
      });

      const resend_timer_data = {
        resend_after: response.data?.resend_interval_seconds || 60,
        last_sent_time: response.data?.last_sent_at || new Date().toISOString(),
      };
      handleOtpSuccess(fullPhone, phone, "login", resend_timer_data);
    } catch (error) {
      const status = error?.response?.status;
      const error_code = error?.response?.data?.error_code || null;
      if (status === 404) {
        // 🔥 fallback to onboarding as customer does not exist.
        await handleOnboarding(fullPhone);
        return;
      } else if (status === 429) {
        showToast(LOGIN_MESSAGES.rateLimited, "error");
      } else if ([400,409].includes(status) ) {
        if (error_code === "OTP_ALREADY_SENT") {
          track(ANALYTICS_EVENTS.OTP_REQUESTED, {
            flow: "login",
            country_code: selectedCountry?.country_code,
            already_sent: true,
          });
          handleOtpSuccess(fullPhone, phone, "login");
          return;
        }
        if (error_code === "ALREADY_LOGGED_IN") {
          setShowDeviceSwitchingDrawer(true);
          return;
        }
        showToast(LOGIN_MESSAGES.invalidPhone, "error");
      } 
      else if(status===500){
        if (error_code ==="OTP_SEND_FAILED"){
        showToast(LOGIN_MESSAGES.otpSendFailed, "error");
        }
      else {
        showToast(LOGIN_MESSAGES.generic, "error");
      }
      }
      else {
        showToast(LOGIN_MESSAGES.generic, "error");
      }
      track(ANALYTICS_EVENTS.OTP_REQUEST_FAILED, {
        flow: "login",
        country_code: selectedCountry?.country_code,
        reason: error_code || status || "unexpected_error",
      });
    } finally {
      setShake(false);
    }
  };
  const handleConsentBasedDeviceSwitching = async () => {
    try {
      track(ANALYTICS_EVENTS.CONSENT_BASED_DEVICE_SWITCHING_INITIATED, {
        country_code: selectedCountry?.country_code,
      });
      // Sanitize and validate phone number before sending to API
      const sanitizedPhone = sanitizePhoneNumber(phone, selectedCountry.phone_code);
      if (!sanitizedPhone || !isPhoneNumberValid(sanitizedPhone)) {
        showToast(LOGIN_MESSAGES.invalidPhone, "error");
        return;
      }
      //Attach country code to the sanitized local phone number to get the full international format before sending to API.
      const fullPhone = `${selectedCountry.phone_code}${sanitizedPhone}`;
      const response = await consentBasedDeviceSwitching.mutateAsync({
        phone_number: fullPhone,
        consent: true,
      });

      track(ANALYTICS_EVENTS.CONSENT_BASED_DEVICE_SWITCHING_SUCCEEDED, {
        country_code: selectedCountry?.country_code,
      });

      const resendTimerData = {
        resend_after: response.data?.resend_interval_seconds || 60,
        last_sent_time: response.data?.last_sent_at || new Date().toISOString(),
      };
      handleOtpSuccess(fullPhone, phone, "login", resendTimerData, true);

    } catch (error) {
      // If error code is OTP_ALREADY_SENT, we can still proceed to the OTP verification page as the user has already requested an OTP. We will just show a toast message informing them that an OTP has already been sent.
      const error_code = error?.response?.data?.error_code || null;
      if (error_code === "OTP_ALREADY_SENT") {
        track(ANALYTICS_EVENTS.CONSENT_BASED_DEVICE_SWITCHING_SUCCEEDED, {
          country_code: selectedCountry?.country_code,
          already_sent: true,
        });
        const fullPhone = `${selectedCountry.phone_code}${sanitizePhoneNumber(phone, selectedCountry.phone_code)}`;
        const resendTimerData = {
        resend_after:  60,
        last_sent_time: new Date().toISOString(),
      };
        showToast("An OTP has already been sent to your phone. Please check your messages.", "info");
        handleOtpSuccess(fullPhone, phone, "login", resendTimerData, true);
        return;
      }
      track(ANALYTICS_EVENTS.CONSENT_BASED_DEVICE_SWITCHING_FAILED, {
        country_code: selectedCountry?.country_code,
      });
      showToast("We couldn’t switch devices at the moment. Please try again.", "error");
      console.error("Error occurred while switching devices:", error);
    }
    finally {
      setShowDeviceSwitchingDrawer(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 px-2 py-4">
      <ConsentBasedDeviceSwitchingDrawer
        isOpen={showDeviceSwitchingDrawer}
        onClose={() => setShowDeviceSwitchingDrawer(false)}
        onConsent={handleConsentBasedDeviceSwitching}
        isPending={consentBasedDeviceSwitching.isPending}
      />
       
      <div className="w-full max-w-lg p-12 bg-white rounded-3xl shadow-lg border border-gray-100">
        <div className="mb-8 text-center flex flex-col items-center">
          <img
            src={import.meta.env.VITE_APP_LOGO_URL}
            alt={APP.name}
            className="mb-4 h-auto w-36 max-w-[70vw] sm:w-40 md:w-44"
          />
          <p className="-translate-x-2 text-base text-gray-500 sm:-translate-x-3 md:-translate-x-3">
            {APP.tagline}
          </p>
        </div>

        
        {isMismatch && (
          <Disclaimer
            message={`Looks like you're outside ${selectedCountry?.country_name}. ${APP.name} currently operates in
            ${selectedCountry?.country_name} — please use a ${selectedCountry?.country_name} mobile number.`}
            dismissible
            className="mb-4"
          />
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendOtp();
          }}
        >
          <div className="mb-6">
            <label className="text-sm text-gray-500 mb-2 block" htmlFor="phone">
              Phone number
            </label>

            <div
              className={`mt-1 flex min-h-12 items-center border rounded-xl overflow-hidden
      transition-[box-shadow,border-color] duration-200 ease-in-out
      focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-1
      hover:border-gray-400
      ${error ? "border-red-500 focus-within:ring-red-500" : ""}
      ${shake ? "animate-shake" : ""}
    `}
            >
              {/* Country prefix */}
              <div className="flex shrink-0 self-stretch items-center gap-2 border-r border-gray-200 bg-gray-50 pl-3 pr-4 text-sm text-gray-700 whitespace-nowrap">
                <CountryFlag countryCode={selectedCountry?.country_code} />
                <span className="font-medium">
                  {selectedCountry?.phone_code}
                </span>
              </div>

              {/* Input */}
              <input
                type="tel"
                id="phone"
                maxLength={10}
                ref={inputRef}
                placeholder={
                  isMdViewport ? "Enter your phone number" : "Enter phone number"
                }
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (error) setError("");
                }}
                className="min-w-0 flex-1 bg-transparent px-3 py-3 text-[15px] outline-none placeholder:text-gray-400 sm:px-4"
              />
            </div>

            {error && <p className="text-red-500 text-xs mt-2">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={initiateLogin.isPending || initiateOnboarding.isPending}
            className="
  w-full 
  bg-primary 
  text-white 
  py-3.5 
  rounded-xl 
  font-semibold 
  text-base
  transition-all duration-200
  hover:bg-primary-hover
  hover:shadow-md
  active:scale-[0.98]
  disabled:opacity-50
  disabled:cursor-not-allowed
  cursor-pointer
"
          >
            {(initiateLogin.isPending || initiateOnboarding.isPending) ? "Please wait..." : "Continue"}
          </button>
        </form>

        {/*  */}
        <LegalAgreementStatement/>
         
      </div>
    </div>
  );
};

export default Login;
