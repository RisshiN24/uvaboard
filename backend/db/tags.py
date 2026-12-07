import mysql.connector.aio
import logging
from .config import db_config

async def db_list_tags():
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "SELECT * FROM Tags"
            try:
                # TODO: Do I pass in an empty tuple or nothing and just one arg?
                await cur.execute(query, ())
                res = await cur.fetchall()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            return res

async def db_check_tag(tag_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "SELECT tag_id FROM Tags WHERE tag_id = %s"
            try:
                await cur.execute(query, (str(tag_id),))
                res = await cur.fetchone()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            return res
