# Backend routes:
- I will specify what inputs are taken for these routes. Assume required unless specified otherwise.
- You are also shown what the entity schemas are. You are to make sure that the code is creating unique IDs (UUIDs), and that datetimes that the route callback function must handle are calculated (ex: creation date)
- Because you also know the types for all fields in the DB and also any other constraints, make sure that your input validation handles that accordingly so we can minimize DB calls as much as possible (better performance)
- In the route, stub (by placing a comment with a TODO) what exactly I need to do. Don't write out what the DB function should look like or what the call to it will look like. That is my role.
- **Note to self**: when thinking about what routes a backend will need, it helps to think about functionalities.
When thinking about functionalities, we want to think about what objects or 'things' we want our system's users to be able to interact with. 
    - Once we get those objects down AND their relationships with other objects (in this app, it's all objects/entities that are persisted), we can easily figure out what needs to be supported (appropriate CRUD). We can answer the question: **"What information do I want to see, create, update, and/or delete?"**

## Entity references
- Send `tag_id` or `org_id` for a single selection, and `tag_ids` for multiple tags. Keep names for display, text search, and name edits.
- Event filters, signup, interest changes, and organization-specific routes declare ID inputs and return HTTP 503 until the handwritten lookups are updated. Event creation accepts IDs and still needs database wiring.

## Authentication
- Login
    - Input: email, password
    - Handwritten database logic retrieves the user and stored password hash by email (AI leaves TODO comments only).
    - Verify the submitted password against the stored hash using a standalone password verification utility, following the FastAPI documentation.
    - On successful verification, issue a JWT with the user ID as its subject.
    - Signup uses a standalone password hashing utility; storage remains handwritten database logic.
    - JWT will be used later. We'll have browser client store it in local storage, and then look for it on requests to the backend.
- Signup 
    - Input: name, UVA email (must end in @virginia.edu), password, `tag_ids`
    - should do nearly everything login does but instead of checking if this user already exists, it will create one (see user table for what is needed), and return an HTTP error if creation cannot be done.
    - Interests
        - Signup will also take user's interests which are tags, only tags in the Tags table are provided as options for the user to choose
        - If a tag is passed that is not valid, there should be an error raised and signup shouldn't proceed 

## Viewing/reading
- Get all tags (`GET /tags`)
    - Input: none. Available without authentication.
    - Output: a list of `tag_id` and `tag_name` pairs. The frontend displays names and stores IDs for event creation.
- Get all organizations (`GET /orgs`)
    - Input: none. Available without authentication.
    - Output: a list of organizations, each with `org_id`, `org_name`, `uva_status`, and `creation_date`. The frontend displays names and submits the selected `org_id`.
- Get events
    - Input: name (optional text search), `tag_ids` (optional), `org_id` (optional)
    - Should be able to filter by tag, org, name (for search, can do fuzzy match)
        - This will involve using EventTags
        - This will involve reading from OrgEvents
    - Sort by ascending date, default, unchanging
    - Filter by default to events occuring AFTER the current time
    - No pagination for v0/MVP.
- Get this user's created events
    - Input: user ID (found using dependency)
    - Filter on Events using that user ID
- Get this user's saved events
    - Input: user ID (found using dependency)
    - Filter on saved events using that user ID and then join saved events with events to get the events
- Get this user's interests
    - Input: user ID (found using dependency)
    - Similar process to getting user saved events
- Get this user's orgs (where they are the/an admin)
    - Input: user ID (found using dependency)
    - Similar process to getting user saved events
- Get an org's events
    - Input: user ID (found using dependency; used to validate admin status), `org_id`
    - We'll then search for (user ID, org ID) tuple in OrgAdmins
    - If found, then return org events for that org ID
    - Else, return error.

## Creating
- Create event
    - Input: user_id (found using dependency), event details (name, poster, event date), `tag_ids` (optional), `org_id` (optional)
    - Org linking
        - Org admins can link an event to an org they are part of
        - Admin status for an org must be verified before creating the event because our DB doesn't have a check in place
    - Add to Events table
- Creating a saved event (for that user)
    - Input: user_id, event_ids
    - Verify that all events exise - else: error
    - Add to SavedEvents the (user_id, event_id) tuples
- Create interests (user tags)
    - Input: user_id (found using dependency; used to ensure this is the user's interests), `tag_ids`
    - Verify all supplied tag IDs exist in Tags, else: error
    - Add to UserInterests the (user_id, tag_id) tuples
    - This could mean simply adding to a list of user tags that user already has
- Create event tags
    - Input: user_id (found using dependency; used to ensure this is the user's event), event_id (frontend should be storing these), `tag_ids`
    - Verify all supplied tag IDs exist in Tags, else: error
    - Verify that the event exists in Events - else: error
    - Add tags to an event by adding (event_id, tag_id) tuples to the EventTags table
- Create feedback
    - Input: content, stars (int), event_id (optional), user_id (optional)
- Create report
    - Input: category, notes, event_id (optional), user_id (optional)

**NOTE**: We are not creating orgs nor are we creating tags (tags are created by us, the app owners, for content control)
- Creating and registering with an org:  
    - User can contact us (app admins) over email (off-platform)  
    - We will directly vet, create the org if not already exists, and update their status as an org admin internally  
    - This seems to be the safest way to do it.  
    - Handling orgs on our app is tricky because we don't just want anyone claiming to own an org and act on their behalf. 

## Updating
- Update user data (name)
    - Input: user_id, new name
    - Can't update user_id
- Update event data (that this user created OR that are in the user's org because being an admin should have privileges)
    - Input: event_id, any piece of event data that should be mutable (name, poster, event_date) - this excludes creation_date, user_id and event_id
- Update org data (if the user is this org's admin)
    - Input: `org_id` (identifies the organization), name, uva_status. The organization ID and creation date are immutable.

**NOTE**: For simplicity we won't have updates for feedback and report, if a user wants to send more detail or update details provided, they can directly contact us externally via email.

## Deleting
- Delete user
    - Input: user_id
    - This will end up being a cascade delete, but that's for the SQL to handle
- Delete event that this user created
    - Input: user_id, event_ids
    - Validate that the user created all those events (by checking the Events table) - if not, error
    - Then, delete from Events
- Delete event tags
    - Input: user_id, event_id, `tag_ids`
    - Verify all supplied tag IDs exist in Tags, else: error
    - Validate all (event_id, tag_id) tuples are valid in EventTags, else: error
    - Delete those tuples
- Delete saved event
    - Input: user_id, event_ids (as many as needed)
    - Validate all (user_id, event_id) tuples in SavedEvents
    - If any invalid, then stop and return error
    - Else, delete.
- Delete org event (if user is an admin)
    - Input: user_id (to validate admin status), `org_id`, event_id(s)
    - Validate admin status
    - If valid, then remove events based on the event ids passed in
    - Ensure that all those (org_id, event_id) tuples exist in OrgEvents before deletion
    - If invalid events passed in then stop and return error.
    - This only removes the link to that event from the org, it doesn't actually delete the event
    - Only the user who created it can delete that event
- Delete interests
    - Input: user_id, `tag_ids`
    - Verify all supplied tag IDs exist in Tags, else: error
    - Get all (user_id, tag_id) tuples in UserInterests, if any invalid, then error
    - Delete those tuples.
    - Don't have to delete all of them, again, this is essentially like *updating*
- Delete organization (if user is an admin)
    - Input: user_id, `org_id`
    - Verify that this user is an admin by checking for (user_id, org_id) in OrgAdmins - else: error
    - Delete the org (cascade delete)

# Tables

## Entity Tables
There are 6.

User (user_id, name, email, password, creation_date)
Tag (tag_id, name)
Org (org_id, name, uva_status, creation_date)
Report (report_id, category, notes, submit_date, event_id, user_id)
Feedback (feedback_id, content, stars, submit_date, event_id, user_id)
Event (event_id, name, poster, creation_date, event_date, event_creator)

## Relationship Tables
There are 5.

UserInterests (tag_id, user_id)
EventTags (tag_id, event_id)
SavedEvents (user_id, event_id)
OrgEvents (event_id, org_id)
OrgAdmins (user_id, org_id)

# Backend dependencies:
- General Authentication: Verifying the session (JWT verification)
- AI may implement JWT verification and user_id extraction without database access. Database checks remain handwritten TODOs. 