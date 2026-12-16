import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { Observer } from "gsap/Observer";
import { TextPlugin } from "gsap/TextPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { CustomEase } from "gsap/CustomEase";
import { RoughEase, ExpoScaleEase, SlowMo } from "gsap/EasePack";

export const MUSEO_EASE = "museoEase";

if (typeof window !== "undefined") {
  gsap.registerPlugin(
    useGSAP,
    Flip,
    ScrollTrigger,
    ScrollToPlugin,
    Observer,
    TextPlugin,
    MotionPathPlugin,
    CustomEase,
    RoughEase,
    ExpoScaleEase,
    SlowMo
  );
  // Signature crisp-out architectural museum easing curve matching CSS cubic-bezier(0.22, 1, 0.36, 1)
  CustomEase.create(MUSEO_EASE, "M0,0 C0.22,1 0.36,1 1,1");
}

export { gsap, useGSAP, ScrollTrigger, CustomEase };
