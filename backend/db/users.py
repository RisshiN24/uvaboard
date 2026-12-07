import mysql.connector.aio
import logging

from .config import db_config

async def db_create_user(user_id, name, email, creation_date, hashed_password):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            logging.warning("Cursor established.")
            query = "INSERT INTO Users (user_id, full_name, email, hashed_password, creation_date) VALUES (%s, %s, %s, %s, %s)"
            try:
                await cur.execute(query, (str(user_id), name, email, hashed_password, creation_date))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception


async def db_list_created_events(user_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "SELECT * FROM Events WHERE event_creator = %s"
            try:
                await cur.execute(query, (str(user_id),))
                res = await cur.fetchall()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            # res is a list, could be empty
            return res

async def db_list_saved_events(user_id):
    # First get all rows in SavedEvents that have user_id = user_id
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = """
                WITH saved_event_ids AS (
                    SELECT event_id FROM SavedEvents WHERE user_id = %s
                )
                SELECT *
                FROM saved_event_ids INNER JOIN Events
                    ON Events.event_id = saved_event_ids.event_id
            """
            try:
                await cur.execute(query, (str(user_id),))
                res = await cur.fetchall()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            # res is a list, could be empty
            return res

async def db_save_events(user_id, event_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "INSERT INTO SavedEvents (user_id, event_id) VALUES (%s, %s)"
            try:
                for event_id in event_ids:
                    await cur.execute(query, (str(user_id), str(event_id)))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_remove_saved_events(user_id, event_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "DELETE FROM SavedEvents WHERE user_id = %s AND event_id = %s"
            try:
                for event_id in event_ids:
                    await cur.execute(query, (str(user_id), str(event_id)))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_add_interests(user_id, tag_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "INSERT INTO UserInterests (user_id, tag_id) VALUES (%s, %s)"
            try:
                for tag_id in tag_ids:
                    await cur.execute(query, (str(user_id), str(tag_id)))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception


async def db_list_interests(user_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = """WITH user_interest_tag_ids AS (
                SELECT tag_id FROM UserInterests WHERE user_id = %s
            )
            SELECT *
            FROM Tags INNER JOIN user_interest_tag_ids
                ON user_interest_tag_ids.tag_id = Tags.tag_id
            """
            try:
                await cur.execute(query, (str(user_id),))
                res = await cur.fetchall()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            return res

async def db_delete_interests(user_id, tag_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "DELETE FROM UserInterests WHERE user_id = %s AND tag_id = %s"
            try:
                for tag_id in tag_ids:
                    await cur.execute(query, (str(user_id), str(tag_id)))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_list_administered_orgs(user_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = """
                WITH adminstered_org_ids AS (
                    SELECT org_id FROM OrgAdmins WHERE user_id = %s
                )
                SELECT *
                FROM adminstered_org_ids INNER JOIN Orgs
                    ON Orgs.org_id = adminstered_org_ids.org_id
            """
            try:
                await cur.execute(query, (str(user_id),))
                res = await cur.fetchall()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            return res

async def db_get_user(user_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "SELECT * FROM Users WHERE user_id = %s"
            try:
                await cur.execute(query, (str(user_id),))
                res = await cur.fetchone()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception 
            return res

async def db_update_user(user_id, name):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "UPDATE Users SET full_name = %s WHERE user_id = %s"
            try:
                await cur.execute(query, (str(user_id), name))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_delete_user(user_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "DELETE FROM Users WHERE user_id = %s"
            try:
                await cur.execute(query, (str(user_id),))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception