from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, field_validator, model_validator
from datetime import date
import database


app = FastAPI()

app.mount("/static", StaticFiles(directory="static"), name="static")


class Room(BaseModel):
    room_no: int
    room_type: str
    floor: int
    room_price: int

class BookingRequest(BaseModel):
    first_name: str
    last_name: str
    phone_no: str
    room_no: int
    check_in: date
    check_out: date

    # check if the date values entered are not overlapping
    @model_validator(mode='after')
    def validate_dates(self):
        if self.check_out <= self.check_in:
            raise ValueError("Check-out date must be after check-in date")
        return self



@app.get("/")
def home():
    return FileResponse('static/rooms.html')


# add room details
@app.post("/app/add-rooms")
def rooms(room: Room):
    success = database.add_rooms_to_db(
        room.room_no,
        room.room_type,
        room.floor,
        room.room_price
    )

    if not success:
        raise HTTPException(status_code=400, detail="Could not add rooms. Please check your input.")

    return {"success": success}



# get all the rooms in the db
@app.get("/app/rooms-details")
def get_rooms():
    all_rooms = database.get_rooms_from_db()
    return {"rooms": all_rooms}


# Delete a room
@app.delete("/app/delete-room/{room_no}")
def delete_room(room_no: int):
    success, message = database.delete_room_from_db(room_no)
    if not success:
        raise HTTPException(status_code=404, detail=f"Room {room_no} not found")

    return {"message": message}


# Add a booking
@app.post("/app/add-bookings")
def create_booking(booking: BookingRequest):
    success, message = database.add_booking_to_db(
        first_name=booking.first_name,
        last_name=booking.last_name,
        phone_no=booking.phone_no,
        room_no=booking.room_no,
        check_in=str(booking.check_in),
        check_out=str(booking.check_out)
    )

    #if not successful
    if not success:
        raise HTTPException(status_code=404, detail=message)

    return {"message": message}



# get all customers in the database
@app.get('/app/customers')
def get_customers():
        customer_data = database.get_cust_from_db()
        return {"customers": customer_data}



# get details of all the bookings
@app.get("/app/bookings-details")
def get_bookings():
    # Fetch joined customer + booking records from SQLite
    data = database.get_bookings_with_cust()
    return {"status": "success", "bookings": data}


# Cancel a booking
@app.patch("/app/delete-booking/{booking_id}")
def cancel_booking(booking_id: int):
    success= database.cancel_a_booking(booking_id)
    if not success:
        raise HTTPException(status_code=404, detail=f"Booking {booking_id} not found")
    return {"message": f"Booking {booking_id} is cancelled"}


# Get a booking detail by name search
@app.get("/app/booking/search-by-name/")
def search_booking_from_db(query_name: str):
    results = database.search_booking_by_name(query_name)
    return {"status": "success", "results": results }


