import type { CharactersData, GameSettings, GirlProfile, MinimapSnapshot, TimeOfDay } from '../types/game';

type Listener<T> = (payload: T) => void;

export interface EventMap {
  'room:changed': { roomId: string; name: string; subtitle: string };
  'nearby:changed': { girl: GirlProfile | null; roomId: string };
  'dialogue:request-open': { girl: GirlProfile; roomId: string };
  'dialogue:trigger-nearby': void;
  'dialogue:opened': { girlId: string };
  'dialogue:closed': { girlId: string };
  'minimap:update': MinimapSnapshot;
  'player:teleport-to-girl': { girlId: string };
  'settings:updated': GameSettings;
  'characters:updated': CharactersData;
  'time:changed': TimeOfDay;
  'game:pause-input': boolean;
  'toast:show': string;
}

class TypedEventBus {
  private listeners = new Map<keyof EventMap, Set<Listener<never>>>();

  on<K extends keyof EventMap>(event: K, fn: Listener<EventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Listener<never>);
    return () => {
      set?.delete(fn as Listener<never>);
    };
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      (fn as Listener<EventMap[K]>)(payload);
    }
  }
}

export const EventBus = new TypedEventBus();
