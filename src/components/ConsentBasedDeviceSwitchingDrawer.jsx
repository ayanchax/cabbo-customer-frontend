import { useEffect, useLayoutEffect, useRef } from "react";
import { Laptop, Smartphone, X } from "lucide-react";
import { useMediaQuery } from "@/hooks";

export const ConsentBasedDeviceSwitchingDrawer = ({
  isOpen,
  onClose,
  onConsent,
  isPending = false,
}) => {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const continueButtonRef = useRef(null);
  const handleTouchStartY = useRef(null);

  useLayoutEffect(() => {
    if (isOpen) continueButtonRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !isPending) {
        event.preventDefault();
        onClose?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isPending, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5"
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-gray-950/40 backdrop-blur-[1px] animate-fade-in sm:bg-gray-950/30"
        onMouseDown={() => {
          if (!isPending) onClose?.();
        }}
      />
      <section
        aria-labelledby="device-switching-title"
        aria-describedby="device-switching-description"
        aria-modal="true"
        className="relative w-full max-w-md rounded-t-3xl bg-white px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl animate-slide-up sm:rounded-3xl"
        role="dialog"
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-5 flex h-4 w-12 touch-none items-start justify-center sm:hidden"
          onTouchStart={(event) => {
            handleTouchStartY.current = event.touches[0]?.clientY ?? null;
          }}
          onTouchEnd={(event) => {
            const endY = event.changedTouches[0]?.clientY;
            if (
              !isPending &&
              handleTouchStartY.current !== null &&
              endY - handleTouchStartY.current > 48
            ) {
              onClose?.();
            }
            handleTouchStartY.current = null;
          }}
        >
          <span className="mt-2 h-1.5 w-10 rounded-full bg-gray-200" />
        </div>
        <button
          aria-label="Close device switching prompt"
          className="absolute right-4 top-4 rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
          disabled={isPending}
          onClick={onClose}
          type="button"
        >
          <X aria-hidden="true" size={20} />
        </button>

        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-primary">
          {isDesktop ? (
            <Laptop aria-hidden="true" size={27} />
          ) : (
            <Smartphone aria-hidden="true" size={27} />
          )}
        </div>
        <h2 className="pr-8 text-xl select-none font-bold tracking-tight text-gray-900" id="device-switching-title">
          Continue on this device?
        </h2>
        <p className="mt-3 text-[15px] select-none leading-6 text-gray-600" id="device-switching-description">
          You are currently signed in on another device. If you continue here, you&apos;ll be signed out there.
        </p>

         

        <div className="mt-7 flex flex-col gap-2">
          <button
            className="w-full rounded-xl bg-primary px-5 py-3.5 text-base font-semibold text-white transition hover:bg-primary-hover focus:outline-2 focus:outline-offset-2 focus:outline-primary active:scale-[0.99] motion-reduce:transition-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPending}
            onClick={onConsent}
            ref={continueButtonRef}
            type="button"
          >
            {isPending ? "Please wait..." : "Continue"}
          </button>
          <button
            className="w-full rounded-xl px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-400 motion-reduce:transition-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isPending}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
        </div>
      </section>
    </div>
  );
};

