import { useEffect, useState } from "react";
import type { EventStream, VisualizationEvent, VisualizationNetwork } from "../types";

type EventLogProps = {
  eventStream: EventStream;
  network: VisualizationNetwork;
};

export function EventLog({ eventStream, network }: EventLogProps) {
  const [events, setEvents] = useState<VisualizationEvent[]>(() => eventStream.getAll());
  const subtitle =
    network.source === "mud"
      ? "Reactive MUD observer feed"
      : network.source === "prototype"
        ? "Live on-chain observer feed"
        : "Fallback observer feed";

  useEffect(() => eventStream.subscribe(setEvents), [eventStream]);

  return (
    <aside className="event-log">
      <div className="panel-title">Event Log</div>
      <div className="panel-subtitle">{subtitle}</div>
      <div className="event-list">
        {events.map((event, index) => (
          <div className="event-item" key={`${event.timestamp}-${event.entity}-${index}`}>
            <span className="event-time">[{event.timestamp}]</span>
            <span>{event.message}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}
