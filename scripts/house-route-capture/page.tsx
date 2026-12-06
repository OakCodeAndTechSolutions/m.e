import type { Metadata } from 'next';
import HouseRouteCapture from './render';

export const metadata: Metadata = {
  title: 'Local house route capture',
  robots: { index: false, follow: false },
};
export default function Capture() {
  return <HouseRouteCapture />;
}
