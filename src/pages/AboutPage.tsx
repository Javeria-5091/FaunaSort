import { ArrowRight, Cpu, FolderCheck, Image, ShieldAlert, Workflow } from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER, CONFIDENCE_THRESHOLD } from '../constants';
import type { FaunaCategory } from '../types';
import { CategoryIcon } from '../components/CategoryBadge';

const PIPELINE_STEPS = [
  {
    title: 'Image',
    description: 'Upload a JPG, PNG, or WEBP file (up to 10 MB) or provide a direct image link.',
    icon: Image,
  },
  {
    title: 'n8n',
    description: 'Your request is sent directly to the n8n automation webhook pipeline.',
    icon: Workflow,
  },
  {
    title: 'Trained MobileNetV3 Model',
    description: 'A custom-trained MobileNetV3 classifier scores the image across FaunaSort categories.',
    icon: Cpu,
  },
  {
    title: 'Category',
    description: 'The predicted category, confidence score, and saved path are returned and stored locally.',
    icon: FolderCheck,
  },
];

const CATEGORY_DETAILS: Record<FaunaCategory, { title: string; examples: string }> = {
  Pets: {
    title: 'Pets',
    examples: 'Dogs, cats, rabbits, guinea pigs, and other household companion animals.',
  },
  Birds: {
    title: 'Birds',
    examples: 'Songbirds, owls, parrots, penguins, eagles, ducks, and other avian species.',
  },
  Ocean_Animals: {
    title: 'Ocean Animals',
    examples: 'Fish, dolphins, whales, sea turtles, jellyfish, octopuses, and coral reef wildlife.',
  },
  Other: {
    title: 'Other',
    examples: 'Any other animal or ambiguous photo, including predictions below 70% confidence.',
  },
};

export function AboutPage() {
  const thresholdPct = Math.round(CONFIDENCE_THRESHOLD * 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
          About FaunaSort
        </h1>
        <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
          How images move through the classification pipeline, the four sorting categories, and the 70% confidence rule.
        </p>
      </div>

      {/* Pipeline Flow */}
      <section className="glass-card rounded-3xl p-6 sm:p-8">
        <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-white">
          How It Works
        </h2>
        <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
          Image → n8n → Trained MobileNetV3 Model → Category
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          {PIPELINE_STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="relative flex flex-col">
                <div className="flex flex-1 flex-col rounded-2xl border border-[#2563EB]/15 bg-[#EFF6FF]/75 p-5 dark:border-[#38BDF8]/18 dark:bg-[#0F172A]/70">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#38BDF8] text-white shadow-sm">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold text-[#0F172A] dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    {step.description}
                  </p>
                </div>
                {idx < PIPELINE_STEPS.length - 1 && (
                  <ArrowRight
                    aria-hidden="true"
                    className="hidden md:block absolute -right-3 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-[#2563EB] dark:text-[#38BDF8]"
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* The 70% Rule */}
      <section className="glass-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2C4768] to-[#4F74A1] text-white shadow-md">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-white">
              The {thresholdPct}% Confidence Rule
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              To keep your sorted folders reliable, FaunaSort applies a strict{' '}
              <strong className="font-semibold text-[#1D4ED8] dark:text-[#7DD3FC]">
                {thresholdPct}% confidence threshold
              </strong>
              . Predictions at or above {thresholdPct}% are sorted into their detected category (Pets, Birds, or Ocean Animals). Any prediction with confidence below {thresholdPct}% is automatically routed to{' '}
              <strong className="font-semibold text-[#2C4768] dark:text-[#BFDBFE]">Other</strong>{' '}
              instead of risking a mislabeled folder.
            </p>
          </div>
        </div>

        {/* Visual threshold scale */}
        <div className="mt-6">
          <div className="relative h-4 overflow-hidden rounded-full bg-[#DBEAFE] dark:bg-[#1E293B]">
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#2C4768] to-[#4F74A1]"
              style={{ width: `${thresholdPct}%` }}
            />
            <div
              className="absolute inset-y-0 right-0 bg-gradient-to-r from-[#2563EB] to-[#38BDF8]"
              style={{ width: `${100 - thresholdPct}%` }}
            />
            <div
              className="absolute inset-y-0 w-0.5 bg-white"
              style={{ left: `${thresholdPct}%` }}
              aria-hidden="true"
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs font-medium">
            <span className="text-[#2C4768] dark:text-[#BFDBFE]">
              0% – {thresholdPct - 1}% → Sorted to Other
            </span>
            <span className="text-[#1D4ED8] dark:text-[#7DD3FC]">
              {thresholdPct}% – 100% → Predicted category
            </span>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0F172A] dark:text-white">
          Categories
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {CATEGORY_ORDER.map((category) => {
            const meta = CATEGORY_META[category];
            const info = CATEGORY_DETAILS[category];
            return (
              <div key={category} className="glass-card flex items-start gap-4 rounded-2xl p-5">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${meta.orbClass}`}>
                  <CategoryIcon category={category} className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                    {info.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    {info.examples}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
