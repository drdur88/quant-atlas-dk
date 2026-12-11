CREATE TABLE `feeds` (
	`id` integer PRIMARY KEY NOT NULL,
	`attempted` integer NOT NULL,
	`success` integer,
	`due` integer NOT NULL,
	`error` text,
	`points` text DEFAULT '[]' NOT NULL
);
