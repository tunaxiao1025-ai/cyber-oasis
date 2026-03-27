import { useEffect, useMemo, useRef, useState } from "react";
import type {
  EventStream,
  VisualizationEvent,
  VisualizationNetwork,
} from "../types";

type EventLogProps = {
  eventStream: EventStream;
  network: VisualizationNetwork;
};

type EventCategory = "movement" | "action" | "system" | "error";

const FILTERS: Array<{ id: "all" | EventCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "movement", label: "Movement" },
  { id: "action", label: "Action" },
  { id: "system", label: "System" },
  { id: "error", label: "Error" },
];

function classifyEvent(event: VisualizationEvent): EventCategory {
  const message = event.message.toLowerCase();

  if (message.includes("error") || message.includes("fail")) return "error";
  if (
    event.type === "spawned" ||
    message.includes("sync") ||
    message.includes("observer")
  )
    return "system";
  if (
    (event.type === "action" && event.action === "move") ||
    message.includes(" moved ")
  )
    return "movement";
  return "action";
}

export function EventLog({ eventStream, network }: EventLogProps) {
  const [events, setEvents] = useState<VisualizationEvent[]>(() =>
    eventStream.getAll(),
  );
  const [activeFilter, setActiveFilter] = useState<"all" | EventCategory>(
    "all",
  );
  const [search, setSearch] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [isOpen, setIsOpen] = useState(() =>
    typeof window === "undefined" ? true : window.innerWidth > 1180,
  );
  const listRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const subtitle =
    network.source === "mud"
      ? "Reactive MUD observer feed"
      : network.source === "prototype"
        ? "Live on-chain observer feed"
        : "Fallback observer feed";

  useEffect(() => eventStream.subscribe(setEvents), [eventStream]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 1280) setIsOpen(true);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const onCommand = (event: Event) => {
      const command = (event as CustomEvent<{ command?: string }>).detail
        ?.command;
      if (command === "toggle-event-log") {
        setIsOpen((open) => !open);
      }
      if (command === "toggle-event-autoscroll") {
        setAutoScroll((current) => !current);
      }
      if (command === "focus-event-search") {
        setIsOpen(true);
        window.requestAnimationFrame(() => searchRef.current?.focus());
      }
    };

    window.addEventListener("cyber:ui-command", onCommand as EventListener);
    return () =>
      window.removeEventListener(
        "cyber:ui-command",
        onCommand as EventListener,
      );
  }, []);

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return events.filter((event) => {
      const category = classifyEvent(event);
      const matchesFilter = activeFilter === "all" || category === activeFilter;
      const matchesSearch =
        query.length === 0 ||
        event.message.toLowerCase().includes(query) ||
        event.entity.toLowerCase().includes(query) ||
        event.timestamp.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [activeFilter, events, search]);

  useEffect(() => {
    if (!autoScroll || !listRef.current) return;
    listRef.current.scrollTo({ top: 0, behavior: "smooth" });
  }, [autoScroll, filteredEvents]);

  return (
    <>
      <button
        className={`event-log-handle ${isOpen ? "open" : ""}`}
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        {isOpen ? "Hide feed" : "Open feed"}
      </button>

      <aside className={`event-log ${isOpen ? "open" : "collapsed"}`}>
        <div className="event-log-header">
          <div>
            <div className="panel-title">Event Log</div>
            <div className="panel-subtitle">{subtitle}</div>
          </div>
          <span className="event-count-badge">{filteredEvents.length}</span>
        </div>

        <div className="event-log-toolbar">
          <input
            className="event-search"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search events"
            ref={searchRef}
            value={search}
          />
          <button
            className={`ghost-button ${autoScroll ? "active" : ""}`}
            onClick={() => setAutoScroll((current) => !current)}
            type="button"
          >
            Auto-scroll {autoScroll ? "on" : "off"}
          </button>
        </div>

        <div className="event-filter-row">
          {FILTERS.map((filter) => (
            <button
              className={`filter-chip ${filter.id} ${activeFilter === filter.id ? "active" : ""}`}
              key={filter.id}
              onClick={() => setActiveFilter(filter.id)}
              type="button"
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="event-list" ref={listRef}>
          {filteredEvents.length > 0 ? (
            filteredEvents.map((event, index) => {
              const category = classifyEvent(event);
              return (
                <div
                  className={`event-item ${category}`}
                  key={`${event.timestamp}-${event.entity}-${index}`}
                  style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
                >
                  <div className="event-item-head">
                    <span className="event-time">[{event.timestamp}]</span>
                    <span className={`event-tag ${category}`}>{category}</span>
                  </div>
                  <span>{event.message}</span>
                </div>
              );
            })
          ) : (
            <div className="skeleton-stack">
              <div className="event-item skeleton-card" />
              <div className="event-item skeleton-card" />
              <div className="event-item skeleton-card" />
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
