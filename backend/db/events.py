import mysql.connector
import mysql.connector.aio

from .config import db_config

async def get_events(name, tag_ids, current_time):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            final = []
            query = ""
            if name:
                # Case 1
                if tags:
                    query = """
                        WITH tagged_event_ids AS (
                            SELECT event_id
                            FROM EventTags
                            WHERE tag_id = %s
                        )
                        SELECT *
                        FROM Events INNER JOIN tagged_event_ids
                            ON tagged_event_ids.event_id = Events.event_id
                        WHERE event_date >= %s 
                            AND name LIKE %s
                        ORDER BY event_date
                    """
                    try:
                        for tag_name in tags:
                            await cur.execute(query, (tag_name, current_time, "%"+name+"%"))
                            res = await cur.fetchall()
                            final.extend(res)
                    except mysql.connector.Error:
                        raise Exception
                # Case 2
                else:
                    query = """
                        SELECT *
                        FROM Events
                        WHERE event_date >= %s
                            AND name LIKE %s
                        ORDER BY event_date
                    """
                    await cur.execute(query, (current_time, "%"+name+"%"))
                    final = await cur.fetchall()
            else:
                # Case 3
                if tags:
                    query = """
                        WITH tagged_event_ids AS (
                            SELECT event_id
                            FROM EventTags
                            WHERE tag_id = %s
                        )
                        SELECT *
                        FROM Events INNER JOIN tagged_event_ids
                            ON tagged_event_ids.event_id = Events.event_id
                        WHERE event_date >= %s
                        ORDER BY event_date
                    """
                    try:
                        for tag_name in tags:
                            await cur.execute(query, (tag_name, current_time))
                            res = await cur.fetchall()
                            final.extend(res)
                    except mysql.connector.Error:
                        raise Exception
                # Case 4
                else:
                    query = """
                        SELECT *
                        FROM Events
                        WHERE event_date >= %s
                        ORDER BY event_date
                    """
                    await cur.execute(query, (current_time,))
                    final = await cur.fetchall()
            return final

async def create_event(event_id, name, poster, event_date, creation_date, user_id, requested_tag_ids, org_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query1 = "INSERT INTO Events (event_id, event_name, creation_date, event_date, event_creator) VALUES (%s, %s, %s, %s, %s)"
            query2 = "INSERT INTO OrgEvents (org_id, event_id) VALUES (%s, %s)"
            query3 = "INSERT INTO EventTags (event_id, tag_id) VALUES (%s, %s)"
            try:
                await cur.execute(query1, (event_id, event_name, creation_date, event_date, user_id))
                await cur.execute(query2, (org_id, event_id))
                for tag_id in requested_tag_ids:
                    await cur.execute(query3, (event_id, tag_id))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception

async def delete_events(user_id, event_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "DELETE FROM Events WHERE event_creator = %s AND event_id = %s"
            try:
                for event_id in event_ids:
                    await cur.execute(query, (user_id, event_id))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception

async def update_event(event_id, name, poster, event_date):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            attr_queries = {
                "name": "UPDATE Events SET name = %s WHERE event_id = %d",
                "poster": "UPDATE Events SET poster = %s WHERE event_id = %d",
                "event_date": "UPDATE Events SET event_date = %s WHERE event_id = %d"
            }
            try:
                if name:
                    await cur.execute(attr_queries["name"], (name, event_id))
                if poster:
                    await cur.execute(attr_queries["poster"], (poster, event_id))
                if event_date:
                    await cur.execute(attr_queries["event_date"], (event_date, event_id))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception

async def add_event_tags(event_id, tag_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "INSERT INTO EventTags (event_id, tag_id) VALUES (%s, %s)"
            try:
                for tag_id in tag_ids:
                    await cur.execute(query, (event_id, tag_id))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception

async def delete_event_tags(event_id, tag_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "DELETE FROM EventTags WHERE event_id = %s AND tag_id = %s"
            try:
                for tag_id in tag_ids:
                    await cur.execute(query, (event_id, tag_id))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception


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
