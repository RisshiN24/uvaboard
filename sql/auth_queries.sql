-- LOGIN
-- Retrieve hashed password for given email
-- Email/password provided should match email and password in DB
-- Password is hashed in DB so we'll need to compare to hashed provided password
-- TODO: I think that's how this works - review SHA-256 logic
SELECT hashed_password FROM Users WHERE email = %s;

-- SIGNUP
-- User will provide their email, name, and a password
-- We will generate a user_id for them
-- We will hash their password and store that - we will also store the creation date (using some sort of now() function)
INSERT INTO Users (user_id, full_name, email, hashed_password, creation_date) VALUES (%s, %s, %s, %s, %s);