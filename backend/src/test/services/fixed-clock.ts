import { Clock } from "../../domain/services/clock.js";

export const NOW = new Date("2026-01-31T12:00:00.000Z");

export const fixedClock: Clock = () => NOW;
