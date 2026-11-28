-- CRUD SQL Statements for each of the six entity tables
-- Uses ? for values not yet known/specified
-- Does not include the relationship CRUD or any of the auth sql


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