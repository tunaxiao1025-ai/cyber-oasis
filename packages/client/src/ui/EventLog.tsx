import { useEffect, useState } from "react";
import type { EventStream, VisualizationEvent, VisualizationNetwork } from "../types";

type EventLogProps = {
  eventStream: EventStream;
  network: VisualizationNetwork;
};

export function EventLog({ eventStream, network }: EventLogProps) {
  const [events, setEvents] = useState<VisualizationEvent[]>(() => eventStream.getAll());

  useEffect(() => eventStream.subscribe(setEvents), [eventStream]);

  return (
    <aside className="event-log">
      <div className="panel-title">Event Log</div>
      <div className="panel-subtitle">
        {network.source === "mud" ? "Reactive MUD observer feed" : "Fallback observer feed"}
      </div>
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
