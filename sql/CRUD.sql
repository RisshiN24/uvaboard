-- CRUD SQL Statements for each of the six entity tables
-- Uses ? for values not yet known/specified


-- User -----------------------------------------------


-- Create
INSERT INTO User (name, email, password, creation_date)
VALUES (?, ?, ?, ?);

-- Retrieve (one)
SELECT user_id, name, email, password, creation_date
FROM User
WHERE user_id = ?;

-- Retrieve (by email, e.g. login)
SELECT user_id, name, email, password, creation_date
FROM User
WHERE email = ?;

-- Retrieve (all)
SELECT user_id, name, email, creation_date
FROM User;

-- Update
UPDATE User
SET name = ?, email = ?, password = ?
WHERE user_id = ?;

-- Delete
DELETE FROM User
WHERE user_id = ?;


-- Tag -------------------------------------------------


-- Create
INSERT INTO Tag (name)
VALUES (?);

-- Retrieve (one)
SELECT tag_id, name
FROM Tag
WHERE tag_id = ?;

-- Retrieve (all)
SELECT tag_id, name
FROM Tag;

-- Update
UPDATE Tag
SET name = ?
WHERE tag_id = ?;

-- Delete
DELETE FROM Tag
WHERE tag_id = ?;


-- Org -------------------------------------------------


-- Create
INSERT INTO Org (name, uva_status, creation_date)
VALUES (?, ?, ?);

-- Retrieve (one)
SELECT org_id, name, uva_status, creation_date
FROM Org
WHERE org_id = ?;

-- Retrieve (all)
SELECT org_id, name, uva_status, creation_date
FROM Org;

-- Update
UPDATE Org
SET name = ?, uva_status = ?
WHERE org_id = ?;

-- Delete
DELETE FROM Org
WHERE org_id = ?;


-- Event -----------------------------------------------


-- Create (poster is nullable)
INSERT INTO Event (name, poster, creation_date, event_date)
VALUES (?, ?, ?, ?);

-- Retrieve (one)
SELECT event_id, name, poster, creation_date, event_date
FROM Event
WHERE event_id = ?;

-- Retrieve (all, soonest first)
SELECT event_id, name, poster, creation_date, event_date
FROM Event
ORDER BY event_date;

-- Update
UPDATE Event
SET name = ?, poster = ?, event_date = ?
WHERE event_id = ?;

-- Delete
DELETE FROM Event
WHERE event_id = ?;


-- Feedback --------------------------------------------


-- Create (stars must be 1-5)
INSERT INTO Feedback (content, stars, submit_date, event_id, user_id)
VALUES (?, ?, ?, ?, ?);

-- Retrieve (one)
SELECT feedback_id, content, stars, submit_date, event_id, user_id
FROM Feedback
WHERE feedback_id = ?;

-- Retrieve (all feedback for an event)
SELECT feedback_id, content, stars, submit_date, event_id, user_id
FROM Feedback
WHERE event_id = ?;

-- Update
UPDATE Feedback
SET content = ?, stars = ?
WHERE feedback_id = ?;

-- Delete
DELETE FROM Feedback
WHERE feedback_id = ?;


-- Report --------------------------------------------------------------


-- Create (notes is nullable)
INSERT INTO Report (category, notes, submit_date, event_id, user_id)
VALUES (?, ?, ?, ?, ?);

-- Retrieve (one)
SELECT report_id, category, notes, submit_date, event_id, user_id
FROM Report
WHERE report_id = ?;

-- Retrieve (all reports for an event)
SELECT report_id, category, notes, submit_date, event_id, user_id
FROM Report
WHERE event_id = ?;

-- Update
UPDATE Report
SET category = ?, notes = ?
WHERE report_id = ?;

-- Delete
DELETE FROM Report
WHERE report_id = ?;

-- CRUD SQL Statements for each of the seven relationship tables
-- Uses ? for values not yet known/specified
-- No Update statements: rows consist only of the key pair, so to change
-- a link, delete the old row and create a new one


-- Org_Tag ---------------------------------------------


-- Create
INSERT INTO Org_Tag (tag_id, org_id)
VALUES (?, ?);

-- Retrieve (all tags for an org)
SELECT t.tag_id, t.name
FROM Org_Tag ot
         JOIN Tag t ON t.tag_id = ot.tag_id
WHERE ot.org_id = ?;

-- Retrieve (all orgs with a tag)
SELECT o.org_id, o.name, o.uva_status, o.creation_date
FROM Org_Tag ot
         JOIN Org o ON o.org_id = ot.org_id
WHERE ot.tag_id = ?;

-- Delete
DELETE FROM Org_Tag
WHERE tag_id = ? AND org_id = ?;


-- Interests -------------------------------------------


-- Create
INSERT INTO Interests (tag_id, user_id)
VALUES (?, ?);

-- Retrieve (all tags a user is interested in)
SELECT t.tag_id, t.name
FROM Interests i
         JOIN Tag t ON t.tag_id = i.tag_id
WHERE i.user_id = ?;

-- Retrieve (all users interested in a tag)
SELECT u.user_id, u.name, u.email, u.creation_date
FROM Interests i
         JOIN User u ON u.user_id = i.user_id
WHERE i.tag_id = ?;

-- Delete
DELETE FROM Interests
WHERE tag_id = ? AND user_id = ?;


-- Event_Tag -------------------------------------------


-- Create
INSERT INTO Event_Tag (tag_id, event_id)
VALUES (?, ?);

-- Retrieve (all tags for an event)
SELECT t.tag_id, t.name
FROM Event_Tag et
         JOIN Tag t ON t.tag_id = et.tag_id
WHERE et.event_id = ?;

-- Retrieve (all events with a tag, soonest first)
SELECT e.event_id, e.name, e.poster, e.creation_date, e.event_date
FROM Event_Tag et
         JOIN Event e ON e.event_id = et.event_id
WHERE et.tag_id = ?
ORDER BY e.event_date;

-- Delete
DELETE FROM Event_Tag
WHERE tag_id = ? AND event_id = ?;


-- Creates ---------------------------------------------


-- Create
INSERT INTO Creates (user_id, event_id)
VALUES (?, ?);

-- Retrieve (all events created by a user, soonest first)
SELECT e.event_id, e.name, e.poster, e.creation_date, e.event_date
FROM Creates c
         JOIN Event e ON e.event_id = c.event_id
WHERE c.user_id = ?
ORDER BY e.event_date;

-- Retrieve (creator(s) of an event)
SELECT u.user_id, u.name, u.email, u.creation_date
FROM Creates c
         JOIN User u ON u.user_id = c.user_id
WHERE c.event_id = ?;

-- Delete
DELETE FROM Creates
WHERE user_id = ? AND event_id = ?;


-- Saves -----------------------------------------------


-- Create
INSERT INTO Saves (user_id, event_id)
VALUES (?, ?);

-- Retrieve (all events saved by a user, soonest first)
SELECT e.event_id, e.name, e.poster, e.creation_date, e.event_date
FROM Saves s
         JOIN Event e ON e.event_id = s.event_id
WHERE s.user_id = ?
ORDER BY e.event_date;

-- Retrieve (all users who saved an event)
SELECT u.user_id, u.name, u.email, u.creation_date
FROM Saves s
         JOIN User u ON u.user_id = s.user_id
WHERE s.event_id = ?;

-- Delete
DELETE FROM Saves
WHERE user_id = ? AND event_id = ?;


-- Belongs_To ------------------------------------------


-- Create
INSERT INTO Belongs_To (event_id, org_id)
VALUES (?, ?);

-- Retrieve (all orgs an event belongs to)
SELECT o.org_id, o.name, o.uva_status, o.creation_date
FROM Belongs_To b
         JOIN Org o ON o.org_id = b.org_id
WHERE b.event_id = ?;

-- Retrieve (all events belonging to an org, soonest first)
SELECT e.event_id, e.name, e.poster, e.creation_date, e.event_date
FROM Belongs_To b
         JOIN Event e ON e.event_id = b.event_id
WHERE b.org_id = ?
ORDER BY e.event_date;

-- Delete
DELETE FROM Belongs_To
WHERE event_id = ? AND org_id = ?;


-- Runs ------------------------------------------------


-- Create
INSERT INTO Runs (user_id, org_id)
VALUES (?, ?);

-- Retrieve (all orgs a user runs)
SELECT o.org_id, o.name, o.uva_status, o.creation_date
FROM Runs r
         JOIN Org o ON o.org_id = r.org_id
WHERE r.user_id = ?;

-- Retrieve (all users who run an org)
SELECT u.user_id, u.name, u.email, u.creation_date
FROM Runs r
         JOIN User u ON u.user_id = r.user_id
WHERE r.org_id = ?;

-- Delete
DELETE FROM Runs
WHERE user_id = ? AND org_id = ?;