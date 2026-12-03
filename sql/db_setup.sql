-- Select the DB
USE cs4750project;

-- Create tables (main entities)
CREATE TABLE Users (
    user_id varchar(36) PRIMARY KEY, -- created using uuid() 
    full_name varchar(200) NOT NULL, 
    email varchar(200) UNIQUE NOT NULL,
    hashed_password varchar(64) NOT NULL, -- SHA-256 hash (for security reasons, we don't store plaintext passwords)
    creation_date datetime NOT NULL
);

CREATE TABLE Tags (
    tag_id varchar(36) PRIMARY KEY,
    tag_name varchar(36) NOT NULL
);

CREATE TABLE Orgs (
    org_id varchar(36) PRIMARY KEY, -- created using uuid() 
    org_name varchar(200) NOT NULL, 
    uva_status boolean NOT NULL,
    creation_date datetime NOT NULL
);

CREATE TABLE Events (
    event_id varchar(36) PRIMARY KEY, -- created using uuid() 
    event_name varchar(200) NOT NULL, 
    creation_date datetime NOT NULL,
    event_date datetime NOT NULL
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
    REFERENCES Events(event_id),
    CONSTRAINT fk_report_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id)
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
    REFERENCES Events(event_id),
    CONSTRAINT fk_feedback_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id)
);

-- Create tables (relationship)
CREATE TABLE OrgTags (
    tag_id varchar(36) NOT NULL,
    org_id varchar(36) NOT NULL,
    CONSTRAINT fk_orgtag_tag
    FOREIGN KEY (tag_id)
    REFERENCES Tags(tag_id),
    CONSTRAINT fk_orgtag_org
    FOREIGN KEY (org_id)
    REFERENCES Orgs(org_id)
);

CREATE TABLE UserInterests (
    user_id varchar(36) NOT NULL,
    tag_id varchar(36) NOT NULL,
    CONSTRAINT fk_userinterests_tag
    FOREIGN KEY (tag_id)
    REFERENCES Tags(tag_id),
    CONSTRAINT fk_userinterests_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id)
);

CREATE TABLE EventTags (
    tag_id varchar(36) NOT NULL,
    event_id varchar(36) NOT NULL,
    CONSTRAINT fk_eventtags_tag
    FOREIGN KEY (tag_id)
    REFERENCES Tags(tag_id),
    CONSTRAINT fk_eventtags_event
    FOREIGN KEY (event_id)
    REFERENCES Events(event_id)
);

CREATE TABLE CreatedEvents (
    user_id varchar(36) NOT NULL,
    event_id varchar(36) NOT NULL,
    CONSTRAINT fk_createdevents_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id),
    CONSTRAINT fk_createdevents_event
    FOREIGN KEY (event_id)
    REFERENCES Events(event_id)
);

CREATE TABLE SavedEvents (
    user_id varchar(36) NOT NULL,
    event_id varchar(36) NOT NULL,
    CONSTRAINT fk_savedevents_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id),
    CONSTRAINT fk_savedevents_event
    FOREIGN KEY (event_id)
    REFERENCES Events(event_id)
);

CREATE TABLE OrgEvents (
    org_id varchar(36) NOT NULL,
    event_id varchar(36) NOT NULL,
    CONSTRAINT fk_orgevents_org
    FOREIGN KEY (org_id)
    REFERENCES Orgs(org_id),
    CONSTRAINT fk_orgevents_event
    FOREIGN KEY (event_id)
    REFERENCES Events(event_id)
);

CREATE TABLE OrgAdmins (
    user_id varchar(36) NOT NULL,
    org_id varchar(36) NOT NULL,
    CONSTRAINT fk_orgadmins_org
    FOREIGN KEY (org_id)
    REFERENCES Orgs(org_id),
    CONSTRAINT fk_orgadmins_user
    FOREIGN KEY (user_id)
    REFERENCES Users(user_id)
);
