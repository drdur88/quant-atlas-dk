CREATE TABLE `world_cache` (
	`key` text PRIMARY KEY NOT NULL,
	`attempted` integer NOT NULL,
	`success` integer,
	`due` integer NOT NULL,
	`payload` text DEFAULT '[]' NOT NULL
);
