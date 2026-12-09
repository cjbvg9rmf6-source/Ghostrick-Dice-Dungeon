CREATE TABLE `game_rooms` (
  `code` text PRIMARY KEY NOT NULL,
  `host_token` text NOT NULL,
  `host_deck` text NOT NULL,
  `guest_token` text,
  `state` text,
  `rev` integer DEFAULT 0 NOT NULL,
  `updated_at` integer NOT NULL
);
