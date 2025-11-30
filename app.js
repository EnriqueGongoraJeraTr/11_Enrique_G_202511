let map;
let infowindow;
let markers = [];

// Default location: Tokyo
const TOKYO = { lat: 35.6895, lng: 139.6917 };

// Map Restrictions
const TOKYO_BOUNDS = {
    north: 35.817813,
    south: 35.501286,
    west: 138.942758,
    east: 139.914758,
};

async function initialize() {
    initMap();
    infowindow = new google.maps.InfoWindow();

    // Close infowindow when clicking the map background
    map.addListener("click", () => {
        infowindow.close();
    });

    // 1. Fetch Data & Render UI
    await fetchAndRenderParks();
    
    // 2. Setup "My Location" Button
    addCurrentLocationButton();
}

const initMap = () => {
    map = new google.maps.Map(document.getElementById("map"), {
        center: TOKYO,
        zoom: 12,
        mapId: "6703ebda343aada34441969a",
        
        // Restriction for viewable area
        restriction: {
            latLngBounds: TOKYO_BOUNDS,
            strictBounds: false, 
        },
        // zoom restrictions
        minZoom: 10, 
        
        mapTypeControl: false,
        fullscreenControl: false,
        streetViewControl: false,
        clickableIcons: false,
    });
};

const fetchAndRenderParks = async () => {
    try {
        const response = await fetch('./data/parks.json');
        const data = await response.json();
        const parks = data.features;

        // Create markers from data
        markers = parks.map((park) => createMarker(park));

        // Add Clusterer
        new markerClusterer.MarkerClusterer({ markers, map });

        // Render the sidebar list using the fetched data
        renderSidePanel(parks);

    } catch (error) {
        console.error("Error loading park data:", error);
    }
};

const createMarker = (park) => {
    const [lng, lat] = park.geometry.coordinates;

    const marker = new google.maps.Marker({
        position: { lat, lng },
        map: map,
        title: park.properties.name,
        icon: {
            url: "./img/park-marker.png",
            scaledSize: new google.maps.Size(40, 40), 
            optimized: false 
        }
    });

    marker.addListener("click", () => {
        const contentString = `
            <div class="infowindow-content">
                <h3>${park.properties.name}</h3>
                <p class="jp-name">${park.properties.name_ja}</p>
                <span class="park-type">${park.properties.type}</span>
            </div>
        `;
        
        infowindow.setContent(contentString);
        infowindow.open(map, marker);
    });

    return marker;
};


const renderSidePanel = (parks) => {
    const listContainer = document.getElementById("park-list");
    listContainer.innerHTML = ""; // Clear list if any

    parks.forEach((park, index) => {
        const li = document.createElement("li");
        li.classList.add("park-item");

        // Add text content
        li.innerHTML = `
            <span class="park-item-name">${park.properties.name}</span>
            <span class="park-item-jp">${park.properties.name_ja}</span>
        `;

        // Add Click Event
        li.addEventListener("click", () => {
            // 1. Get the corresponding marker using the index
            const marker = markers[index];

            // 2. Pan and Zoom to the marker
            map.panTo(marker.getPosition());
            map.setZoom(14);

            // 3. Trigger the marker click event to open the Popup
            google.maps.event.trigger(marker, "click");

            // 4.  Highlight selected list item
            document.querySelectorAll(".park-item").forEach(item => item.classList.remove("selected"));
            li.classList.add("selected");
        });

        listContainer.appendChild(li);
    });
};

// ---------------------------
// UI Utilities
// ---------------------------

const addCurrentLocationButton = () => {
    const locButton = document.createElement("button");
    locButton.classList.add("custom-map-control");
    locButton.textContent = "📍 My Location";
    locButton.title = "Show your current location";
    
    // Place button in bottom-right
    map.controls[google.maps.ControlPosition.RIGHT_BOTTOM].push(locButton);

    locButton.addEventListener("click", () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const pos = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    };
                    map.setCenter(pos);
                    map.setZoom(15);
                    
                    new google.maps.Marker({
                        position: pos,
                        map: map,
                        icon: {
                            path: google.maps.SymbolPath.CIRCLE,
                            scale: 8,
                            fillColor: "#4285F4",
                            fillOpacity: 1,
                            strokeWeight: 2,
                            strokeColor: "white",
                        },
                        title: "You are here"
                    });
                },
                () => {
                    alert("Error: The Geolocation service failed.");
                }
            );
        } else {
            alert("Error: Your browser doesn't support geolocation.");
        }
    });
};