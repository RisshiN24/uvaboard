import logging
import mysql.connector.aio

from .config import db_config

async def db_get_events(event_id, name, tag_ids, current_time):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            if event_id:
                query = "SELECT * FROM Events WHERE event_id = %s"
                try:
                    await cur.execute(query, (str(event_id),))
                    event = await cur.fetchone()
                    return event
                except mysql.connector.Error as err:
                    logging.warning("%s", err)
                    raise Exception
            final = []
            query = ""
            try:
                if name:
                    # Case 1
                    if tag_ids:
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
                                AND event_name LIKE %s
                            ORDER BY event_date
                        """
                        for tag_id in tag_ids:
                            await cur.execute(query, (str(tag_id), current_time, "%"+name+"%"))
                            res = await cur.fetchall()
                            final.extend(res)
                    # Case 2
                    else:
                        query = """
                            SELECT *
                            FROM Events
                            WHERE event_date >= %s
                                AND event_name LIKE %s
                            ORDER BY event_date
                        """
                        await cur.execute(query, (current_time, "%"+name+"%"))
                        final = await cur.fetchall()
                else:
                    # Case 3
                    if tag_ids:
                        logging.warning("%s", tag_ids)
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
                        for tag_id in tag_ids:
                            await cur.execute(query, (str(tag_id), current_time))
                            res = await cur.fetchall()
                            final.extend(res)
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
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

            return final

async def db_create_event(event_id, name, poster, event_date, creation_date, user_id, requested_tag_ids, org_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query1 = "INSERT INTO Events (event_id, event_name, poster, creation_date, event_date, event_creator) VALUES (%s, %s, %s, %s, %s, %s)"
            query2 = "INSERT INTO OrgEvents (org_id, event_id) VALUES (%s, %s)"
            query3 = "INSERT INTO EventTags (event_id, tag_id) VALUES (%s, %s)"
            try:
                logging.warning("Executing first query (inserting into Events)")
                await cur.execute(query1, (str(event_id), name, poster, creation_date, event_date, str(user_id)))
                logging.warning("Executed first query (insert into Events)")
                if org_id:
                    await cur.execute(query2, (str(org_id), str(event_id)))
                    logging.warning("Executed second query (insert into OrgEvents)")
                if requested_tag_ids:
                    for tag_id in requested_tag_ids:
                        await cur.execute(query3, (str(event_id), str(tag_id)))
                        logging.warning("Executed third query (insert into EventTags)")
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_delete_events(user_id, event_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "DELETE FROM Events WHERE event_creator = %s AND event_id = %s"
            try:
                for event_id in event_ids:
                    await cur.execute(query, (str(user_id), str(event_id)))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_update_event(event_id, name, poster, event_date, add_tag_ids, remove_tag_ids):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            attr_queries = {
                "name": "UPDATE Events SET event_name = %s WHERE event_id = %s",
                "poster": "UPDATE Events SET poster = %s WHERE event_id = %s",
                "event_date": "UPDATE Events SET event_date = %s WHERE event_id = %s"
            }
            try:
                if name:
                    await cur.execute(attr_queries["name"], (name, str(event_id)))
                if poster:
                    await cur.execute(attr_queries["poster"], (poster, str(event_id)))
                if event_date:
                    await cur.execute(attr_queries["event_date"], (event_date, str(event_id)))
                if add_tag_ids:
                    query = "INSERT INTO EventTags (event_id, tag_id) VALUES (%s, %s)"
                    for tag_id in add_tag_ids:
                        await cur.execute(query, (str(event_id), str(tag_id)))
                if remove_tag_ids:
                    query = "DELETE FROM EventTags WHERE event_id = %s AND tag_id = %s"
                    for tag_id in remove_tag_ids:
                        await cur.execute(query, (str(event_id), str(tag_id)))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception


async def db_check_event(event_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "SELECT event_id FROM Events WHERE event_id = %s"
            try:
                await cur.execute(query, (str(event_id),))
                res = await cur.fetchone()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            return res
