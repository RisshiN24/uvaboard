import logging
import mysql.connector.aio
from .config import db_config

async def db_list_orgs():
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "SELECT * FROM Orgs"
            try:
                await cur.execute(query)
                res = await cur.fetchall()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            return res

async def db_get_org_id(org_name):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "SELECT org_id FROM Orgs WHERE org_name = %s"
            try:
                await cur.execute(query, (org_name,))
                res = await cur.fetchone()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            return res

async def db_is_org_admin(user_id, org_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "SELECT * FROM OrgAdmins WHERE org_id = %s AND user_id = %s"
            try:
                await cur.execute(query, (str(org_id), str(user_id)))
                res = await cur.fetchone()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            if res:
                return True
            else:
                return False

async def db_update_org(org_id, name = None, uva_status = None):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            attr_queries = {
                "name": "UPDATE Orgs SET name = %s WHERE org_id = %d",
                "uva_status": "UPDATE Orgs SET uva_status = %s WHERE org_id = %d"
            }
            try:
                if name:
                    await cur.execute(attr_queries["name"], (name, str(org_id)))
                if uva_status:
                    await cur.execute(attr_queries["uva_status"], (uva_status, str(org_id)))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_delete_org(org_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "DELETE FROM Org WHERE org_id = %s"
            try:
                await cur.execute(query, (str(org_id),))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_get_org_events(org_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = """
                WITH org_event_ids AS (
                    SELECT event_id FROM OrgEvents WHERE org_id = %s
                )
                SELECT *
                FROM org_event_ids INNER JOIN Events
                    ON Events.event_id = org_event_ids.event_id
            """
            try:
                await cur.execute(query, (str(org_id),))
                res = await cur.fetchall()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            # res is a list, could be empty
            return res

async def db_unlink_org_events(org_id, event_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "DELETE FROM OrgEvents WHERE org_id = %s AND event_id = %s"
            try:
                for event_id in event_ids:
                    await cur.execute(query, (str(org_id), str(event_id)))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_link_org_events(org_id, event_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "INSERT INTO OrgEvents (org_id, event_id) VALUES (%s, %s)"
            try:
                for event_id in event_ids:
                    await cur.execute(query, (str(org_id), str(event_id)))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
