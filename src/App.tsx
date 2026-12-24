import { StarProvider } from "@/components/star-ui/star-provider";
import { StarCursor } from "@/components/star-ui/star-cursor";
import { StarDivider } from "@/components/star-ui/star-divider";
import { ShowcaseHeader } from "@/showcase/showcase-header";
import { HeroSection } from "@/showcase/hero-section";
import { BentoShowcase } from "@/showcase/bento-showcase";
import { ComponentPlayground } from "@/showcase/component-playground";
import { QuickStartSection } from "@/showcase/quick-start";

export function App() {
  return (
    <StarProvider defaultTheme="deep-space" defaultMotionLevel="standard">
      <div className="relative min-h-dvh bg-[var(--star-bg)] text-[var(--star-text)]">
        <StarCursor />
        <ShowcaseHeader />
        <main>
          <HeroSection />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <StarDivider />
          </div>
          <BentoShowcase />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <StarDivider />
          </div>
          <ComponentPlayground />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <StarDivider />
          </div>
          <QuickStartSection />
        </main>
      </div>
    </StarProvider>
  );
}

export default App;
