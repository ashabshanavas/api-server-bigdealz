# Doha Deals Mobile App

A React Native mobile application for discovering the best deals and promotions across Qatar. Built with Expo and integrated with the Doha Deals API.

## Features

### 🏠 Home Screen
- Welcome dashboard with app statistics
- Featured products showcase
- Quick category access
- Recent deals and promotions

### 📱 Products
- Browse all products with filtering and sorting
- Product details with multiple models/variants
- Price comparison (original vs offer price)
- Category and brand filtering
- Pagination support

### 🔍 Search
- Smart search with suggestions
- Recent search history
- Popular categories quick access
- Real-time search results

### 📂 Categories
- Browse products by category
- Popular categories highlighted
- Category-specific product filtering

### 📄 Flyers
- View promotional flyers
- Category-based flyer filtering
- Direct links to promotional content

### 👤 Profile
- App statistics and usage data
- Settings management
- Support and feedback options
- Legal information

## Tech Stack

- **React Native** - Mobile app framework
- **Expo** - Development platform and tools
- **React Navigation** - Navigation between screens
- **React Native Paper** - Material Design components
- **Axios** - HTTP client for API calls
- **Expo Vector Icons** - Icon library

## Installation

1. **Prerequisites**
   - Node.js (v16 or higher)
   - npm or yarn
   - Expo CLI (`npm install -g @expo/cli`)

2. **Install Dependencies**
   ```bash
   cd app
   npm install
   ```

3. **Start Development Server**
   ```bash
   npm start
   # or
   expo start
   ```

4. **Run on Device/Simulator**
   - Scan QR code with Expo Go app (iOS/Android)
   - Press 'i' for iOS simulator
   - Press 'a' for Android emulator

## API Integration

The app connects to the Doha Deals API running on `localhost:3000`. Make sure the backend server is running before testing the mobile app.

### API Endpoints Used
- `GET /api/v1/products` - Product listing with filters
- `GET /api/v1/products/:id` - Single product details
- `GET /api/v1/search` - Product search with suggestions
- `GET /api/v1/categories` - Category listing
- `GET /api/v1/brands` - Brand listing
- `GET /api/v1/flyers` - Promotional flyers
- `GET /api/v1/stats` - App statistics
- `GET /api/v1/health` - Health check

## Project Structure

```
app/
├── App.js                 # Main app component with navigation
├── src/
│   ├── screens/          # Screen components
│   │   ├── HomeScreen.js
│   │   ├── ProductsScreen.js
│   │   ├── ProductDetailScreen.js
│   │   ├── SearchScreen.js
│   │   ├── CategoriesScreen.js
│   │   ├── FlyersScreen.js
│   │   └── ProfileScreen.js
│   └── services/         # API services
│       └── api.js
├── assets/              # Images, fonts, etc.
└── package.json
```

## Key Features Implementation

### Navigation
- Bottom tab navigation for main sections
- Stack navigation for product details
- Deep linking support

### State Management
- React hooks for local state
- API service layer for data fetching
- Loading states and error handling

### UI/UX
- Material Design components
- Responsive layouts
- Pull-to-refresh functionality
- Infinite scrolling for product lists
- Search suggestions and history

### Performance
- Image optimization
- Lazy loading for lists
- Efficient re-rendering
- Memory management

## Configuration

### API Base URL
Update the API base URL in `src/services/api.js`:
```javascript
const API_BASE_URL = 'http://localhost:3000/api/v1';
```

### Environment Variables
Create a `.env` file for environment-specific configuration:
```
API_BASE_URL=http://localhost:3000/api/v1
```

## Development

### Adding New Features
1. Create new screen in `src/screens/`
2. Add navigation route in `App.js`
3. Update API service if needed
4. Test on both iOS and Android

### Styling
- Use StyleSheet for component styles
- Follow consistent color scheme
- Implement responsive design
- Support both light and dark themes

### Testing
- Test on physical devices
- Test on different screen sizes
- Test network connectivity scenarios
- Test API error handling

## Building for Production

### Android
```bash
expo build:android
```

### iOS
```bash
expo build:ios
```

### EAS Build (Recommended)
```bash
# Install EAS CLI
npm install -g @expo/eas-cli

# Configure build
eas build:configure

# Build for platforms
eas build --platform android
eas build --platform ios
```

## Troubleshooting

### Common Issues

1. **Metro bundler issues**
   ```bash
   npx expo start --clear
   ```

2. **Dependencies conflicts**
   ```bash
   rm -rf node_modules
   npm install
   ```

3. **API connection issues**
   - Check if backend server is running
   - Verify API base URL configuration
   - Check network connectivity

4. **Navigation issues**
   - Clear navigation cache
   - Restart development server

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes and test thoroughly
4. Submit pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions:
- Email: support@dohadeals.com
- Phone: +974 1234 5678
- Website: https://dohadeals.com 