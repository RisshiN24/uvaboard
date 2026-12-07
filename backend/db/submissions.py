import mysql.connector.aio
import logging
from .config import db_config

async def db_create_feedback(feedback_id, notes, stars, submit_date, user_id = None, event_id = None):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "INSERT INTO Feedback (feedback_id, notes, stars, submit_date, event_id, user_id) VALUES (%s, %s, %s, %s, %s, %s)"
            try:
                # Event ID and user ID could be None -> NULL in the DB
                await cur.execute(query, (str(feedback_id), notes, stars, submit_date, str(event_id) if event_id else None, str(user_id) if event_id else None))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception

async def db_create_report(report_id, notes, category, submit_date, user_id = None, event_id = None):
    async with await mysql.connector.aio.connect(**db_config) as cnx:
        async with await cnx.cursor(dictionary=True) as cur:
            query = "INSERT INTO Reports (report_id, notes, category, submit_date, event_id, user_id) VALUES (%s, %s, %s, %s, %s, %s)"
            try:
                # Event ID and user ID could be None -> NULL in the DB
                await cur.execute(query, (str(report_id), notes, category, submit_date, str(event_id) if event_id else None, str(user_id) if event_id else None))
                await cnx.commit()
            except mysql.connector.Error as err:
                logging.warning("%s", err)
                raise Exception