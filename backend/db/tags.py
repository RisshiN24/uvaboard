import mysql.connector

from .config import db_config


async def check_tag(tag_id):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "SELECT tag_id FROM Tags WHERE tag_id = %s"
            try:
                await cur.execute(query, (tag_id,))
                res = await cur.fetchone()
            except mysql.connector.Error:
                raise Exception
            return res
