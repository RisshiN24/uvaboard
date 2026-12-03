CREATE ROLE application_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.Users TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.Events TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.Orgs TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.Reports TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.Feedback TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.Tags TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.UserInterests TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.SavedEvents TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.CreatedEvents TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.OrgEvents TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.OrgTags TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.OrgAdmins TO application_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON cs4750project.EventTags TO application_role;