import ItineraryView from '../components/ItineraryView';
import PlannerMap from '../components/PlannerMap';
import TripSetupForm from '../components/TripSetupForm';
import { useTrip } from '../context/TripContext';

export default function PlannerPage() {
  const { plannerMode } = useTrip();

  return (
    <main className="flex-1 grid grid-cols-1 lg:grid-cols-[45%_55%] print:block">
      {/* LEFT PANE: Collapsible Trip Setup Form or Itinerary Timeline (45% width) */}
      <section
        aria-label={plannerMode === 'setup' ? 'Trip configuration' : 'Itinerary planner'}
        className="print-full-width bg-canvas p-5 flex flex-col lg:max-h-[calc(100vh-56px)] lg:overflow-y-auto border-r border-border"
      >
        {plannerMode === 'setup' ? <TripSetupForm /> : <ItineraryView />}
      </section>

      {/* RIGHT PANE: Sticky Full-Height Interactive Map (55% width) */}
      <PlannerMap />
    </main>
  );
}
