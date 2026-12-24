# Spaced repetition

Flashcards use a documented SM-2-derived scheduler. A review rating maps to quality: `again=0`, `hard=3`, `good=4`, and `easy=5`. A lapse resets repetitions and schedules the card for one day. Successful first and second repetitions use one and six days; later intervals are multiplied by the clamped ease factor (minimum 1.30). Each review persists both the rating and resulting schedule, so historical results remain auditable when the algorithm evolves.

Scheduling is a pure domain function, with unit tests, and will be repeated server-side within the review write transaction in the next UI increment. Offline clients queue the rating, not a trusted answer key or arbitrary next-due value.
