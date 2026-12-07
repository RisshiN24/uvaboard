-- Select the DB
USE cs4750project;

-- Create tables (main entities)
CREATE TABLE Users (
    user_id varchar(36) PRIMARY KEY, -- created using uuid() 
    full_name varchar(200) NOT NULL, 
    email varchar(200) UNIQUE NOT NULL,
    hashed_password varchar(200) NOT NULL, -- ~69 bytes if you have a 32 byte tag/hash 
    creation_date datetime NOT NULL
);

-- Advanced SQL: Create a trigger to enforce that the email must end with @virginia.edu
DELIMITER //

CREATE TRIGGER trg_users_require_uva_email
BEFORE INSERT ON Users
FOR EACH ROW
BEGIN
    IF LOWER(NEW.email) NOT LIKE '%@virginia.edu' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Email must end in @virginia.edu.';
    END IF;
END//

DELIMITER ;

CREATE TABLE Tags (
    tag_id varchar(36) PRIMARY KEY,
    tag_name varchar(36) NOT NULL
);

CREATE TABLE Orgs (
    org_id varchar(36) PRIMARY KEY, -- created using uuid() 
    org_name varchar(200) UNIQUE NOT NULL, 
    uva_status boolean NOT NULL,
    creation_date datetime NOT NULL
);

CREATE TABLE Events (
    event_id varchar(36) PRIMARY KEY, -- created using uuid() 
    event_name varchar(200) NOT NULL, 
    poster mediumblob NOT NULL,
    creation_date datetime NOT NULL,
    event_date datetime NOT NULL,
    event_creator varchar(36) NOT NULL,
    CONSTRAINT fk_event_creator
    FOREIGN KEY (event_creator)
    REFERENCES Users(user_id)
    ON DELETE CASCADE
);

CREATE TABLE Reports (
    report_id varchar(36) PRIMARY KEY,
    category varchar(36),
    notes varchar(200) NOT NULL, 
    submit_date datetime NOT NULL,
    event_id varchar(36),
    user_id varchar(36),
    CONSTRAINT fk_report_event
    FOREIGN KEY (event_id)
    REFERENCES Events(event_id)
    ON DELETE SET NULL,
    CONSTRAINT fk_report_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id)
    ON DELETE CASCADE
);

CREATE TABLE Feedback (
    feedback_id varchar(36) PRIMARY KEY,
    notes varchar(200),
    stars int CHECK (stars >= 1 AND stars <= 5) NOT NULL, -- One (1) of our advanced keywords
    submit_date datetime NOT NULL,
    event_id varchar(36),
    user_id varchar(36),
    CONSTRAINT fk_feedback_event
    FOREIGN KEY (event_id)
    REFERENCES Events(event_id)
    ON DELETE CASCADE,
    CONSTRAINT fk_feedback_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id)
    ON DELETE SET NULL
);

-- Advanced SQL: Create a trigger to stop users from leaving feedback on their own event
DELIMITER //

CREATE TRIGGER trg_feedback_no_self_review
BEFORE INSERT ON Feedback
FOR EACH ROW
BEGIN
    IF EXISTS (SELECT 1 FROM Events
               WHERE event_id = NEW.event_id
                 AND event_creator = NEW.user_id) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'You cannot leave feedback on your own event.';
    END IF;
END//

DELIMITER ;

-- Create tables (relationship)
CREATE TABLE OrgTags (
    tag_id varchar(36) NOT NULL,
    org_id varchar(36) NOT NULL,
    CONSTRAINT fk_orgtag_tag
    FOREIGN KEY (tag_id)
    REFERENCES Tags(tag_id)
    ON DELETE CASCADE,
    CONSTRAINT fk_orgtag_org
    FOREIGN KEY (org_id)
    REFERENCES Orgs(org_id)
    ON DELETE CASCADE
);

CREATE TABLE UserInterests (
    user_id varchar(36) NOT NULL,
    tag_id varchar(36) NOT NULL,
    CONSTRAINT fk_userinterests_tag
    FOREIGN KEY (tag_id)
    REFERENCES Tags(tag_id)
    ON DELETE CASCADE,
    CONSTRAINT fk_userinterests_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id)
    ON DELETE CASCADE
);

CREATE TABLE EventTags (
    tag_id varchar(36) NOT NULL,
    event_id varchar(36) NOT NULL,
    CONSTRAINT fk_eventtags_tag
    FOREIGN KEY (tag_id)
    REFERENCES Tags(tag_id)
    ON DELETE CASCADE,
    CONSTRAINT fk_eventtags_event
    FOREIGN KEY (event_id)
    REFERENCES Events(event_id)
    ON DELETE CASCADE
);

CREATE TABLE SavedEvents (
    user_id varchar(36) NOT NULL,
    event_id varchar(36) NOT NULL,
    CONSTRAINT fk_savedevents_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id)
    ON DELETE CASCADE,
    CONSTRAINT fk_savedevents_event
    FOREIGN KEY (event_id)
    REFERENCES Events(event_id)
    ON DELETE CASCADE
);

CREATE TABLE OrgEvents (
    org_id varchar(36) NOT NULL,
    event_id varchar(36) NOT NULL,
    CONSTRAINT fk_orgevents_org
    FOREIGN KEY (org_id)
    REFERENCES Orgs(org_id)
    ON DELETE CASCADE,
    CONSTRAINT fk_orgevents_event
    FOREIGN KEY (event_id)
    REFERENCES Events(event_id)
    ON DELETE CASCADE
);

CREATE TABLE OrgAdmins (
    user_id varchar(36) NOT NULL,
    org_id varchar(36) NOT NULL,
    CONSTRAINT fk_orgadmins_org
    FOREIGN KEY (org_id)
    REFERENCES Orgs(org_id)
    ON DELETE CASCADE,
    CONSTRAINT fk_orgadmins_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id)
    ON DELETE CASCADE
);
