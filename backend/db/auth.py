import logging
import mysql.connector.aio
from .config import db_config

async def db_get_user_hashed_password(email):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "SELECT user_id, hashed_password FROM Users WHERE email = %s"
            try:
                await cur.execute(query, (email,))
                res = await cur.fetchone()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception
            if res is None:
                return None, None
            return res
