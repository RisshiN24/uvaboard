import mysql.connector
from config import db_config

# TODO: See planning-backend.md for DB checks and logic.
async def get_user_hashed_password(email):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "SELECT user_id, hashed_password FROM Users WHERE email = %s"
            try:
                await cur.execute(query, (email,))
                res = await cur.fetchone()
            except mysql.connector.Error:
                raise Exception
            if res is None:
                return None, None
            return res

async def create_user(user_id, name, email, creation_date, hashed_password):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "INSERT INTO Users (user_id, full_name, email, hashed_password, creation_date) VALUES (%s, %s, %s, %s, %s)"
            try:
                await cur.execute(query, (user_id, name, email, hashed_password, creation_date))
                await cnx.commit()
            except mysql.connector.Error:
                raise Exception

async def check_tag(tag_name):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor() as cur:
            query = "SELECT tag_id FROM Tags WHERE tag_name = %s"
            try:
                await cur.execute(query, (tag_name,))
                res = await cur.fetchone()
            except mysql.connector.Error:
                raise Exception
            return res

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
        