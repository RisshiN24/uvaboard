import mysql.connector

from .config import db_config

async def create_user(user_id, name, email, creation_date, hashed_password):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "INSERT INTO Users (user_id, full_name, email, hashed_password, creation_date) VALUES (%s, %s, %s, %s, %s)"
            try:
                await cur.execute(query, (user_id, name, email, hashed_password, creation_date))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception


async def find_created_events(user_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "SELECT * FROM Events WHERE event_creator = %s"
            try:
                await cur.execute(query, (user_id,))
                res = await cur.fetchall()
            except mysql.connector.Error:
                raise Exception
            # res is a list, could be empty
            return res

async def find_saved_events(user_id):
    # First get all rows in SavedEvents that have user_id = user_id
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = """
                WITH saved_event_ids AS (
                    SELECT event_id FROM SavedEvents WHERE user_id = %s
                )
                SELECT *
                FROM saved_event_ids INNER JOIN Events
                    ON Events.event_id = saved_events_ids.event_id
            """
            try:
                await cur.execute(query, (user_id,))
                res = await cur.fetchall()
            except mysql.connector.Error:
                raise Exception
            # res is a list, could be empty
            return res

async def check_event(event_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "SELECT event_id FROM Events WHERE event_id = %s"
            try:
                await cur.execute(query, (event_id,))
                res = await cur.fetchone()
            except mysql.connector.Error:
                raise Exception
            return res

async def create_saved_events(user_id, event_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "INSERT INTO SavedEvents (user_id, event_id) VALUES (%s, %s)"
            try:
                for event_id in event_ids:
                    await cur.execute(query, (user_id, event_id))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception

async def delete_saved_events(user_id, event_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "DELETE FROM SavedEvents WHERE user_id = %s AND event_id = %s"
            try:
                for event_id in event_ids:
                    await cur.execute(query, (user_id, event_id))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception

async def create_interests(user_id, tag_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "INSERT INTO UserInterests (user_id, tag_id) VALUES (%s, %s)"
            try:
                for tag_id in tag_ids:
                    await cur.execute(query, (user_id, tag_id))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception


async def find_interests(user_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "SELECT tag_id FROM UserInterests WHERE user_id = %s"
            try:
                await cur.execute(query, (user_id,))
                res = await cur.fetchall()
            except mysql.connector.Error:
                raise Exception
            # res is a list, could be empty
            return res

async def delete_interests(user_id, tag_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "DELETE FROM UserInterests WHERE user_id = %s AND tag_id = %s"
            try:
                for tag_id in tag_ids:
                    await cur.execute(query, (user_id, tag_id))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception

async def find_administered_orgs(user_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = """
                WITH adminstered_org_ids AS (
                    SELECT org_id FROM OrgAdmins WHERE = user_id = %s
                )
                SELECT *
                FROM adminstered_org_ids INNER JOIN Orgs
                    ON Orgs.org_id = adminstered_org_ids.org_id
            """
            try:
                await cur.execute(query, (user_id,))
                res = await cur.fetchall()
            except mysql.connector.Error:
                raise Exception
            # res is a list, could be empty
            return res

async def update_user_data(user_id, name):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "UPDATE Users SET full_name = %s WHERE user_id = %s"
            try:
                await cur.execute(query, (user_id, name))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception

async def delete_user_data(user_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "DELETE FROM Users WHERE user_id = %s"
            try:
                await cur.execute(query, (user_id,))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception