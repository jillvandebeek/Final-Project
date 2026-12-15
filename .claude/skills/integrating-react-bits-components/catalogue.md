# React Bits shortlist for GreenCart

From the full catalogue at https://reactbits.dev/llms.txt. Check the page for props and dependencies before use.

| Use in GreenCart | Component (CLI id) | Group | Notes |
| --- | --- | --- | --- |
| Score number counting up | Count Up (`CountUp`) | Text Animations | Formatting and decimals |
| Basket total rolling digits | Counter (`Counter`) | Components | Odometer style |
| Soft reveal of explanation text | Blur Text (`BlurText`), Fade Content (`FadeContent`), Animated Content (`AnimatedContent`) | Text / Animations | Keep subtle |
| Result list entering | Animated List (`AnimatedList`) | Components | Spring rows, selection |
| Glass panels and buttons | Glass Surface (`GlassSurface`), Specular Button (`SpecularButton`), Glass Icons (`GlassIcons`) | Components | Check contrast and blur cost |
| Hover light on product cards | Spotlight Card (`SpotlightCard`) | Components | Desktop only effect |
| Onboarding steps | Stepper (`Stepper`) | Components | Spring transitions |
| Alternative compare card | Flip Card (`FlipCard`) | Micro | Click, drag or flick |
| Edge blur under sticky header | Gradual Blur (`GradualBlur`) | Animations | Progressive blur |
| Tap feedback | Click Spark (`ClickSpark`) | Animations | Only on "swap done", reduced motion off |
| Subtle film grain on background | Noise (`Noise`) | Animations | Optional |

Avoid on core screens: cursor effects (Blob Cursor, Splash Cursor, Ghost Cursor), 3D galleries, WebGL text, Falling Text, Glitch Text. They distract from the score and cost performance.
