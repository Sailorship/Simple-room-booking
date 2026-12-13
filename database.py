import os
import sqlite3


BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DB_PATH = os.path.join(BASE_DIR, "homestay.db")


# --- API CONNECTION FUNCTION ---
def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


# --- TABLE INITIALIZATION ---
def init_db():
    conn = get_db_connection()
    w = conn.cursor()

    # Table 1: Rooms
    w.execute("""
        CREATE TABLE IF NOT EXISTS rooms (
            room_no INTEGER NOT NULL PRIMARY KEY,
            room_type VARCHAR(50) NOT NULL,
            floor INTEGER NOT NULL,
            room_price INTEGER NOT NULL
        )
    """)

    # Table 2: Customer
    w.execute("""
        CREATE TABLE IF NOT EXISTS customer (
            cust_id INTEGER PRIMARY KEY AUTOINCREMENT,
            first_name VARCHAR(60) NOT NULL,
            last_name VARCHAR(60) NOT NULL,
            phone_no TEXT NOT NULL
        )
    """)

    # Table 3: Booking
    w.execute("""
        CREATE TABLE IF NOT EXISTS booking (
            booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
            cust_id INTEGER NOT NULL,
            room_no INTEGER NOT NULL,
            check_in DATE NOT NULL,
            check_out DATE NOT NULL,
            is_cancelled INTEGER DEFAULT 0,                    -- 0 = Active, 1 = Cancelled
            FOREIGN KEY (cust_id) REFERENCES customer (cust_id),
            FOREIGN KEY (room_no) REFERENCES rooms (room_no)
        )
    """)

    conn.commit()
    conn.close()

# -- AND check_in = ? >= DATE('now')

# Add values in the tables in the database
def add_booking_to_db(first_name: str, last_name: str, phone_no: str, room_no: int, check_in: str, check_out: str):
    conn = get_db_connection()
    cur = conn.cursor()

    try:
        cur.execute("""
            SELECT 1 FROM booking
            WHERE room_no = ?
              AND check_in < ?   
              AND check_out > ? 
              AND is_cancelled = 0           -- 0 = Active, to ignore cancelled booking date 
            LIMIT 1
        """, (room_no, check_out, check_in))

        if cur.fetchone():
            # Triggering False allows FastAPI to return a HTTP error
            return False, "Room is already booked for these dates."

        # Check if room exists in the database
        cur.execute("SELECT 1 FROM rooms WHERE room_no = ?", (room_no,))
        if not cur.fetchone():
            return False, f"Room number {room_no} does not exist."

        cur.execute("""
        INSERT INTO customer (first_name, last_name, phone_no) VALUES (?, ?, ?)""", (first_name, last_name, phone_no))

        new_cust_id = cur.lastrowid

        cur.execute("""
        INSERT INTO booking (cust_id, room_no, check_in, check_out) VALUES(?,?,?,?) 
        """, (new_cust_id, room_no, check_in, check_out))

        conn.commit()
        return True, "Booking successfully added!"

    except Exception as e:
        conn.rollback()
        print(f'Error adding booking: {e}')
        return False, "Internal error"

    finally:
        conn.close()



#get all booking rows
def get_bookings_with_cust():
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
    SELECT
    b.booking_id,
    c.first_name,
    c.last_name,
    c.phone_no,
    b.room_no,
    b.check_in,
    b.check_out,
    b.is_cancelled
    FROM booking b
    JOIN customer c ON b.cust_id = c.cust_id
    where b.is_cancelled = 0
    """)

    rows = cur.fetchall()
    conn.close()

    booking_list = []

    for row in rows:
        booking_list.append({
            "booking_id": row[0],
            "first_name": row[1],
            "last_name": row[2],
            "phone_no": row[3],
            "room_no": row[4],
            "check_in": row[5],
            "check_out": row[6],
            "is_cancelled": row[7]
        })

    return booking_list



# Search booking by customer name
def search_booking_by_name(query_name:str):
    conn = get_db_connection()
    cur = conn.cursor()

    # Wild card search string to search by first or last name
    search_by = f'%{query_name}%'

    cur.execute("""
    SELECT b.booking_id, c.first_name, c.last_name, c.phone_no, b.room_no, b.is_cancelled 
    FROM booking b 
    JOIN customer c ON b.cust_id = c.cust_id
    WHERE c.first_name LIKE ? OR c.last_name LIKE ?""", (search_by, search_by))
    rows = cur.fetchall()

    conn.close()
    return [dict(row) for row in rows]


# let user insert rooms details
def add_rooms_to_db(room_no: int, room_type: str, floor: int, room_price: int):
    conn = get_db_connection()
    cur = conn.cursor()

    try:
        cur.execute("""
                INSERT INTO rooms (room_no, room_type, floor, room_price)
                VALUES (?, ?, ?, ?)
            """, (room_no, room_type, floor, room_price))
        conn.commit()
        return True, 'Rooms successfully added.'

    except Exception as e:
        conn.rollback()
        print(f"Error adding room: {e}")
        return False

    finally:
        conn.close()


# get all room details
def get_rooms_from_db():
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""SELECT * FROM rooms""")
    rows = cur.fetchall()

    conn.close()
    # Convert SQLite rows to a list of dicts for FastAPI JSON response
    return [dict(row) for row in rows]


# get all registered customers
def get_cust_from_db():
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""SELECT * FROM customer""")
    rows = cur.fetchall()
    conn.close()
    return [dict(row) for row in rows]


# Cancel a booking from db
def cancel_a_booking(booking_id: int) -> bool:
    conn = get_db_connection()
    cur = conn.cursor()

    try:
        cur.execute("""
        UPDATE booking SET is_cancelled = 1 
        WHERE booking_id = ? AND is_cancelled = 0""",
                    (booking_id,))
        conn.commit()
        # rowcount verifies that a booking actually existed with that ID
        return cur.rowcount > 0

    except Exception as e:
        conn.rollback()
        print(f'Error cancelling booking: {e}')
        return False

    finally:
        conn.close()



# Delete room
def delete_room_from_db(room_no: int):
    conn = get_db_connection()
    cur = conn.cursor()

    try:
        cur.execute("""
        DELETE FROM booking WHERE room_no = ?""", (room_no,))
        cur.execute("""
        DELETE FROM rooms WHERE room_no = ?""", (room_no,))

        if cur.rowcount == 0:
            return False, f"Room {room_no} does not exist!"
        conn.commit()
        return True, "Room {room_no} successfully deleted."

    except Exception as e:
        conn.rollback()
        print(f"Error deleting room: {e}")
        return False

    finally:
        conn.close()


if __name__ == "__main__":
    # Running database.py directly initializes/checks the schema
    init_db()
    print(f"Database initialized safely at: {DB_PATH}")





