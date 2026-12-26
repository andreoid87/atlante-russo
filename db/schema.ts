import {sqliteTable,text,integer,primaryKey} from 'drizzle-orm/sqlite-core';
export const notebooks=sqliteTable('notebooks',{owner:text('owner').primaryKey(),data:text('data').notNull(),revision:integer('revision').notNull()});
export const notebookBackups=sqliteTable('notebook_backups',{owner:text('owner').notNull(),revision:integer('revision').notNull(),data:text('data').notNull(),createdAt:text('created_at').notNull()},t=>[primaryKey({columns:[t.owner,t.revision]})]);
