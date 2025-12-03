package com.marketplace.reuse.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.marketplace.reuse.exception.BusinessException;
import com.marketplace.reuse.model.Address;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;

/**
 * Service tính khoảng cách sử dụng Nominatim (OpenStreetMap) - HOÀN TOÀN MIỄN PHÍ, không cần API key
 * Hoặc có thể chuyển sang Google Maps nếu có API key
 */
@Service
public class DistanceService {

    private final RestTemplate restTemplate;
    private final String googleApiKey;
    private final boolean useGoogleMaps;

    public DistanceService(@Value("${google.maps.api.key:}") String googleApiKey) {
        this.restTemplate = new RestTemplate();
        this.googleApiKey = googleApiKey;
        this.useGoogleMaps = googleApiKey != null && !googleApiKey.isBlank();
    }

    public Double calculateDistance(Address origin, Address destination) {
        if (origin == null || destination == null) {
            throw new BusinessException("Địa chỉ không hợp lệ");
        }

        if (useGoogleMaps) {
            return calculateDistanceGoogle(origin, destination);
        } else {
            return calculateDistanceNominatim(origin, destination);
        }
    }

    /**
     * Sử dụng Nominatim (OpenStreetMap) - HOÀN TOÀN MIỄN PHÍ, không cần API key
     * Tính khoảng cách đường chim bay bằng Haversine formula
     */
    private Double calculateDistanceNominatim(Address origin, Address destination) {
        try {
            // Geocode địa chỉ để lấy tọa độ từ Nominatim (miễn phí)
            double[] originCoords = geocodeNominatim(formatAddress(origin));
            double[] destCoords = geocodeNominatim(formatAddress(destination));

            // Tính khoảng cách bằng Haversine formula (đường chim bay)
            double distanceKm = haversineDistance(originCoords[0], originCoords[1], destCoords[0], destCoords[1]);
            
            return distanceKm;
        } catch (Exception e) {
            throw new BusinessException("Không thể tính khoảng cách: " + e.getMessage());
        }
    }

    /**
     * Geocode địa chỉ sử dụng Nominatim (OpenStreetMap) - HOÀN TOÀN MIỄN PHÍ
     * Không cần API key, không giới hạn requests
     */
    private double[] geocodeNominatim(String address) {
        // Sử dụng Nominatim public instance (miễn phí)
        String url = String.format(
                "https://nominatim.openstreetmap.org/search?q=%s&format=json&limit=1&countrycodes=vn",
                encodeUrl(address)
        );
        
        try {
            // Thêm User-Agent header (yêu cầu của Nominatim)
            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.set("User-Agent", "ReuseMarketplace/1.0");
            org.springframework.http.HttpEntity<?> entity = new org.springframework.http.HttpEntity<>(headers);
            
            NominatimResponse[] response = restTemplate.exchange(
                    url,
                    org.springframework.http.HttpMethod.GET,
                    entity,
                    NominatimResponse[].class
            ).getBody();
            
            if (response == null || response.length == 0) {
                throw new BusinessException("Không tìm thấy địa chỉ: " + address);
            }
            
            NominatimResponse result = response[0];
            return new double[]{Double.parseDouble(result.lat), Double.parseDouble(result.lon)};
        } catch (Exception e) {
            throw new BusinessException("Không thể tìm tọa độ địa chỉ: " + e.getMessage());
        }
    }

    /**
     * Tính khoảng cách bằng Haversine formula (đường chim bay)
     */
    private double haversineDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Bán kính Trái Đất tính bằng km
        
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        
        return R * c;
    }

    /**
     * Sử dụng Google Maps API (nếu có API key)
     */
    private Double calculateDistanceGoogle(Address origin, Address destination) {
        String originStr = formatAddress(origin);
        String destinationStr = formatAddress(destination);

        String url = String.format(
                "https://maps.googleapis.com/maps/api/distancematrix/json?origins=%s&destinations=%s&key=%s&units=metric&language=vi",
                encodeUrl(originStr),
                encodeUrl(destinationStr),
                googleApiKey
        );

        try {
            DistanceMatrixResponse response = restTemplate.getForObject(url, DistanceMatrixResponse.class);
            if (response == null || response.rows == null || response.rows.isEmpty()) {
                throw new BusinessException("Không thể tính khoảng cách từ Google Maps");
            }
            Row row = response.rows.get(0);
            if (row.elements == null || row.elements.isEmpty()) {
                throw new BusinessException("Không thể tính khoảng cách từ Google Maps");
            }
            Element element = row.elements.get(0);
            if (!"OK".equals(element.status)) {
                throw new BusinessException("Không thể tính khoảng cách: " + element.status);
            }
            if (element.distance == null) {
                throw new BusinessException("Không thể tính khoảng cách từ Google Maps");
            }
            // Convert từ meters sang kilometers
            return element.distance.value / 1000.0;
        } catch (Exception e) {
            if (e instanceof BusinessException) {
                throw e;
            }
            throw new BusinessException("Lỗi khi gọi Google Maps API: " + e.getMessage());
        }
    }

    private String formatAddress(Address address) {
        StringBuilder sb = new StringBuilder();
        if (address.getStreet() != null && !address.getStreet().isBlank()) {
            sb.append(address.getStreet()).append(", ");
        }
        if (address.getWard() != null && !address.getWard().isBlank()) {
            sb.append(address.getWard()).append(", ");
        }
        if (address.getDistrict() != null && !address.getDistrict().isBlank()) {
            sb.append(address.getDistrict()).append(", ");
        }
        if (address.getCity() != null && !address.getCity().isBlank()) {
            sb.append(address.getCity()).append(", ");
        }
        if (address.getProvince() != null && !address.getProvince().isBlank()) {
            sb.append(address.getProvince()).append(", ");
        }
        if (address.getCountry() != null && !address.getCountry().isBlank()) {
            sb.append(address.getCountry());
        }
        String result = sb.toString().trim();
        if (result.endsWith(",")) {
            result = result.substring(0, result.length() - 1).trim();
        }
        return result;
    }

    private String encodeUrl(String str) {
        try {
            return java.net.URLEncoder.encode(str, java.nio.charset.StandardCharsets.UTF_8);
        } catch (Exception e) {
            return str.replace(" ", "+");
        }
    }

    // Google Maps response classes
    @JsonIgnoreProperties(ignoreUnknown = true)
    private static class DistanceMatrixResponse {
        @JsonProperty("rows")
        public List<Row> rows;
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private static class Row {
        @JsonProperty("elements")
        public List<Element> elements;
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private static class Element {
        @JsonProperty("status")
        public String status;
        @JsonProperty("distance")
        public Distance distance;
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    private static class Distance {
        @JsonProperty("value")
        public Integer value; // in meters
    }

    // Nominatim response class
    @JsonIgnoreProperties(ignoreUnknown = true)
    private static class NominatimResponse {
        @JsonProperty("lat")
        public String lat;
        @JsonProperty("lon")
        public String lon;
    }
}

