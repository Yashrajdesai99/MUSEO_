import type { Metadata } from 'next';
import { TimeMachineExperience } from '@/components/signature/TimeMachineExperience';

export const metadata: Metadata = {
  title: 'THE TIME MACHINE — 4.6 Billion Years | MUSEO',
  description:
    'Journey through seven chronological eras spanning Earth formation, the Precambrian, Paleozoic, Mesozoic, Cenozoic, early humans, and ancient civilizations.',
};

export default function TimeMachinePage() {
  return <TimeMachineExperience />;
}
