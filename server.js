const express = require('express');
const mongoose = require('mongoose'); 
const bcrypt = require('bcrypt');
const cors = require('cors');
const multer = require('multer');
const path = require('path');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

mongoose.connect('mongodb://localhost:27017/registrationDB')
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

const touristSpotSchema = new mongoose.Schema({
  name: String,
  city: String,
  category: String,
  description: String
});
const TouristSpot = mongoose.model('TouristSpot', touristSpotSchema);

const userSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
  location: String,
  bio: String,
  profilePic: String
});
const User = mongoose.model('User', userSchema);

const packageSchema = new mongoose.Schema({
  username: String,
  city: String,
  startDate: String,
  endDate: String
});
const TourismPackage = mongoose.model('TourismPackage', packageSchema);

const busSchema = new mongoose.Schema({
  name: String,
  from: String,
  to: String,
  time: String,
  type: String,
  price: Number
});
const Bus = mongoose.model('Bus', busSchema);

const flightSchema = new mongoose.Schema({
  flightNumber: String,
  airline: String,
  from: String,
  to: String,
  departureTime: String,
  arrivalTime: String,
  date: String,
  class: String,
  availableSeats: [String],
  price: Number
});
const Flight = mongoose.model('Flight', flightSchema);

const trainSchema = new mongoose.Schema({
  trainNumber: String,
  name: String,
  from: String,
  to: String,
  departureTime: String,
  arrivalTime: String,
  duration: String,
  class: String,
  price: Number
});
const Train = mongoose.model('Train', trainSchema);

const restaurantSchema = new mongoose.Schema({
  name: String,
  city: String,
  cuisine: String,
  rating: Number
});
const Restaurant = mongoose.model('Restaurant', restaurantSchema);

const busBookingSchema = new mongoose.Schema({
  username: String,
  busName: String,
  from: String,
  to: String,
  date: String,
  time: String,
  type: String,
  seats: [Number],
  price: Number,
  status: { type: String, default: 'Confirmed' },
  bookedAt: { type: Date, default: Date.now }
});
const BusBooking = mongoose.model('BusBooking', busBookingSchema);

const flightBookingSchema = new mongoose.Schema({
  flight: Object,
  passengers: Array,
  bookingDate: Date
});
const FlightBooking = mongoose.model('FlightBooking', flightBookingSchema);

const trainBookingSchema = new mongoose.Schema({
  username: String,
  train: Object,
  passengers: Array,
  bookingDate: Date
});
const TrainBooking = mongoose.model('TrainBooking', trainBookingSchema);

const travelHistorySchema = new mongoose.Schema({
  username: String,
  transport: String,
  from: String,
  to: String,
  date: String,
  seats: [Number],
  recordedAt: { type: Date, default: Date.now },
  details: Object,
  passengers: Array
});
const TravelHistory = mongoose.model('TravelHistory', travelHistorySchema);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

app.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  try {
    // Check if username or email already exists
    const existingUser = await User.findOne({
      $or: [{ username }, { email }]
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Username or Email already registered' });
    }

    // Hash the password
    const hashed = await bcrypt.hash(password, 10);

    // Save the new user
    const user = new User({ username, email, password: hashed });
    await user.save();

    res.status(201).json({ message: 'User registered successfully' });

  } catch (err) {
    console.error('❌ Registration error:', err);
    res.status(500).json({ error: 'Registration failed due to server error' });
  }
});

app.post('/login', async (req, res) => {
  const { identifier, password } = req.body;
  try {
    const user = await User.findOne({
      $or: [{ username: identifier }, { email: identifier }]
    });
    if (!user) return res.status(400).json({ error: 'Invalid username or email' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Incorrect password' });

    res.json({ message: 'Login successful', username: user.username });
  } catch (err) {
    res.status(500).json({ error: 'Server error during login' });
  }
});

app.post('/update-profile', upload.single('profilePic'), async (req, res) => {
  const { username, location, bio } = req.body;
  const profilePic = req.file ? `/uploads/${req.file.filename}` : undefined;

  try {
    const updateFields = { location, bio };
    if (profilePic) updateFields.profilePic = profilePic;

    const user = await User.findOneAndUpdate(
      { username },
      { $set: updateFields },
      { new: true }
    );

    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({ message: 'Profile updated', user });
  } catch (err) {
    res.status(500).json({ error: 'Error updating profile' });
  }
});

app.get('/user-profile', async (req, res) => {
  const { username } = req.query;
  try {
    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      username: user.username,
      location: user.location,
      bio: user.bio,
      profilePic: user.profilePic
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

app.get('/buses', async (req, res) => {
  const { from, to } = req.query;
  try {
    const buses = await Bus.find({ from, to });
    res.json(buses);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch buses' });
  }
});

app.get('/flights', async (req, res) => {
  const { from, to } = req.query;
  try {
    const flights = await Flight.find({ from, to });
    res.json(flights);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch flights' });
  }
});

app.get('/api/trains', async (req, res) => {
  const { from, to } = req.query;
  try {
    const trains = await Train.find({ from, to });
    res.json(trains);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch trains' });
  }
});

app.post('/api/book-flight', async (req, res) => {
  const { flight, passengers, bookingDate } = req.body;
  try {
    const booking = new FlightBooking({ flight, passengers, bookingDate });
    await booking.save();

    const history = new TravelHistory({
      username: 'Guest',
      transport: 'flight',
      from: flight.from,
      to: flight.to,
      date: flight.date,
      seats: [],
      details: flight,
      passengers
    });
    await history.save();

    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to save flight booking' });
  }
});

app.post('/api/book-train', async (req, res) => {
  const { username, train, passengers, bookingDate } = req.body;
  try {
    const booking = new TrainBooking({ username, train, passengers, bookingDate });
    await booking.save();

    const history = new TravelHistory({
      username: username || 'Guest',
      transport: 'train',
      from: train.from,
      to: train.to,
      date: train.date || '',
      seats: [],
      details: train,
      passengers
    });
    await history.save();

    res.json({ success: true, booking });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to save train booking' });
  }
});

app.post('/save-bus-booking', async (req, res) => {
  const { username, busName, from, to, date, time, type, seats, price } = req.body;
  try {
    const booking = new BusBooking({ username, busName, from, to, date, time, type, seats, price });
    await booking.save();

    const history = new TravelHistory({ username, transport: 'bus', from, to, date, seats });
    await history.save();

    res.status(201).json({ message: 'Bus booking saved successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save bus booking' });
  }
});

app.get('/restaurants', async (req, res) => {
  const { city, preference } = req.query;
  try {
    const query = { city, cuisine: new RegExp(preference, 'i') };
    const restaurants = await Restaurant.find(query).limit(50);
    const results = restaurants.map(r => ({
      name: r.name,
      city: r.city,
      foodType: r.cuisine,
      locationURL: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.name + ' ' + r.city)}`
    }));
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch restaurants' });
  }
});
const carBookingSchema = new mongoose.Schema({
  username: String,
  car: Object,
  passengers: Object,
  from: String,
  to: String,
  pickupDate: String,
  dropDate: String,
  totalPrice: Number,
  bookingDate: { type: Date, default: Date.now }
});
const CarBooking = mongoose.model('CarBooking', carBookingSchema);

app.post('/api/book-car', async (req, res) => {
  const { username, car, passengers, from, to, pickupDate, dropDate, totalPrice } = req.body;

  try {
    const carBooking = new CarBooking({ username, car, passengers, from, to, pickupDate, dropDate, totalPrice });
    await carBooking.save();

    const history = new TravelHistory({
      username: username || 'Guest',
      transport: 'car',
      from,
      to,
      date: pickupDate,
      seats: [],
      details: car,
      passengers: [passengers]
    });
    await history.save();

    res.json({ success: true, carBooking });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to save car booking' });
  }
});
app.get('/user-travel-history', async (req, res) => {
  const { username } = req.query;

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  try {
    const history = await TravelHistory.find({ username }).sort({ recordedAt: -1 });

    if (!history || history.length === 0) {
      return res.json({ history: [] }); 
    }

    res.json({ history });
  } catch (error) {
    console.error('❌ Travel History Fetch Error:', error);
    res.status(500).json({ error: 'Failed to fetch travel history' });
  }
});
app.post('/hotels/multi', async (req, res) => {
  const { cities } = req.body;

  if (!cities || !Array.isArray(cities)) {
    return res.status(400).json({ error: "Invalid city list" });
  }

  try {
    const restaurants = await Restaurant.find({ city: { $in: cities } });

    const hotels = restaurants.map(r => ({
      name: r.name,
      city: r.city,
      location: r.city + " Center",  // You can replace this with real location if available
      phone: "Not Available",       // Dummy phone since restaurant schema doesn’t have it
      foodType: r.cuisine
    }));

    res.json(hotels);
  } catch (err) {
    console.error("❌ Error fetching hotels:", err);
    res.status(500).json({ error: "Failed to fetch hotels" });
  }
});
app.get('/api/spots', async (req, res) => {
  const city = req.query.city;
  if (!city) return res.status(400).json({ error: 'City is required' });

  try {
    const spots = await TouristSpot.find({ city: { $regex: new RegExp(city, 'i') } });
    res.json(spots);
  } catch (err) {
    console.error('❌ Failed to fetch tourist spots:', err);
    res.status(500).json({ error: 'Failed to fetch tourist spots' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
