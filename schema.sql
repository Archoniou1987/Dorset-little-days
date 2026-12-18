create table if not exists places(
 id integer primary key,
 data jsonb not null check ((data->>'id')::int=id),
 sources text[] not null check(cardinality(sources)>0),
 reviewed date not null,
 last_attempt timestamptz,
 review_note text
);
