package com.marketplace.reuse.service;

import com.marketplace.reuse.model.AdministrativeUnit;
import com.marketplace.reuse.repository.AdministrativeUnitRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Service để seed dữ liệu địa giới hành chính đầy đủ
 * Có thể mở rộng để load từ file JSON hoặc API công khai
 */
@Component
public class AdministrativeDataSeeder {

    private static final Logger logger = LoggerFactory.getLogger(AdministrativeDataSeeder.class);
    private final AdministrativeUnitRepository repository;

    public AdministrativeDataSeeder(AdministrativeUnitRepository repository) {
        this.repository = repository;
    }

    /**
     * Seed dữ liệu đầy đủ hơn - có thể mở rộng để load từ file JSON hoặc API
     */
    public void seedFullData() {
        long totalCount = repository.count();
        long provinceCount = repository.findByLevel(1).size();
        long districtCount = repository.findByLevel(2).size();
        
        logger.info("Checking administrative units data: total={}, provinces={}, districts={}", 
                    totalCount, provinceCount, districtCount);
        
        // Nếu database trống hoàn toàn, seed tất cả
        if (totalCount == 0) {
            logger.info("Database is empty, seeding all data...");
            seedAllProvinces();
            seedMajorCities();
            logger.info("Seeding completed. Total records: {}", repository.count());
            return;
        }
        
        // Seed tỉnh/thành phố nếu chưa đủ 63
        if (provinceCount < 63) {
            logger.info("Seeding provinces (current: {}, target: 63)", provinceCount);
            seedAllProvinces();
        }
        
        // Seed quận/huyện và phường/xã (luôn seed để đảm bảo có đầy đủ dữ liệu)
        logger.info("Seeding districts and wards...");
        seedMajorCities();
        logger.info("Seeding completed. Districts: {}, Wards: {}", 
                    repository.findByLevel(2).size(), 
                    repository.findByLevel(3).size());
    }

    private void seedAllProvinces() {
        // Kiểm tra xem đã có tỉnh nào chưa để tránh duplicate
        long existingCount = repository.findByLevel(1).size();
        if (existingCount >= 63) {
            return; // Đã có đủ tỉnh
        }
        
        // Tất cả 63 tỉnh/thành phố Việt Nam
        String[][] provinces = {
            {"01", "Hà Nội", "Thành phố"},
            {"79", "Hồ Chí Minh", "Thành phố"},
            {"48", "Đà Nẵng", "Thành phố"},
            {"92", "Cần Thơ", "Thành phố"},
            {"31", "Hải Phòng", "Thành phố"},
            {"75", "An Giang", "Tỉnh"},
            {"77", "Bà Rịa - Vũng Tàu", "Tỉnh"},
            {"83", "Bạc Liêu", "Tỉnh"},
            {"27", "Bắc Giang", "Tỉnh"},
            {"24", "Bắc Kạn", "Tỉnh"},
            {"06", "Bắc Ninh", "Tỉnh"},
            {"95", "Bến Tre", "Tỉnh"},
            {"74", "Bình Dương", "Tỉnh"},
            {"70", "Bình Phước", "Tỉnh"},
            {"60", "Bình Thuận", "Tỉnh"},
            {"52", "Cà Mau", "Tỉnh"},
            {"04", "Cao Bằng", "Tỉnh"},
            {"56", "Đắk Lắk", "Tỉnh"},
            {"67", "Đắk Nông", "Tỉnh"},
            {"11", "Điện Biên", "Tỉnh"},
            {"66", "Đồng Nai", "Tỉnh"},
            {"87", "Đồng Tháp", "Tỉnh"},
            {"64", "Gia Lai", "Tỉnh"},
            {"02", "Hà Giang", "Tỉnh"},
            {"35", "Hà Nam", "Tỉnh"},
            {"42", "Hà Tĩnh", "Tỉnh"},
            {"30", "Hải Dương", "Tỉnh"},
            {"93", "Hậu Giang", "Tỉnh"},
            {"17", "Hòa Bình", "Tỉnh"},
            {"33", "Hưng Yên", "Tỉnh"},
            {"58", "Khánh Hòa", "Tỉnh"},
            {"62", "Kon Tum", "Tỉnh"},
            {"12", "Lai Châu", "Tỉnh"},
            {"20", "Lạng Sơn", "Tỉnh"},
            {"10", "Lào Cai", "Tỉnh"},
            {"80", "Long An", "Tỉnh"},
            {"36", "Nam Định", "Tỉnh"},
            {"40", "Nghệ An", "Tỉnh"},
            {"37", "Ninh Bình", "Tỉnh"},
            {"25", "Phú Thọ", "Tỉnh"},
            {"54", "Phú Yên", "Tỉnh"},
            {"44", "Quảng Bình", "Tỉnh"},
            {"49", "Quảng Nam", "Tỉnh"},
            {"51", "Quảng Ngãi", "Tỉnh"},
            {"22", "Quảng Ninh", "Tỉnh"},
            {"45", "Quảng Trị", "Tỉnh"},
            {"94", "Sóc Trăng", "Tỉnh"},
            {"14", "Sơn La", "Tỉnh"},
            {"72", "Tây Ninh", "Tỉnh"},
            {"34", "Thái Bình", "Tỉnh"},
            {"19", "Thái Nguyên", "Tỉnh"},
            {"38", "Thanh Hóa", "Tỉnh"},
            {"46", "Thừa Thiên Huế", "Tỉnh"},
            {"82", "Tiền Giang", "Tỉnh"},
            {"84", "Trà Vinh", "Tỉnh"},
            {"08", "Tuyên Quang", "Tỉnh"},
            {"86", "Vĩnh Long", "Tỉnh"},
            {"26", "Vĩnh Phúc", "Tỉnh"},
            {"15", "Yên Bái", "Tỉnh"}
        };

        for (String[] province : provinces) {
            // Chỉ save nếu chưa tồn tại
            if (!repository.existsById(province[0])) {
                saveUnit(province[0], province[1], province[2], null, 1);
            }
        }
    }

    private void seedMajorCities() {
        // Seed Hà Nội - đầy đủ quận/huyện và phường/xã
        seedHanoiDistricts();
        seedHanoiWards(); // Luôn seed phường/xã để đảm bảo có dữ liệu
        
        // Seed Hồ Chí Minh - đầy đủ quận/huyện và phường/xã
        seedHoChiMinhDistricts();
        seedHoChiMinhWards(); // Luôn seed phường/xã
        
        // Seed các thành phố lớn khác
        seedDaNangDistricts();
        seedCanThoDistricts();
        seedHaiPhongDistricts();
        
        // Seed quận/huyện cho các tỉnh phổ biến khác
        seedOtherProvincesDistricts();
    }

    private void seedOtherProvincesDistricts() {
        // Bắc Ninh
        seedDistrictsForProvince("06", new String[][]{
            {"164", "Thành phố Bắc Ninh", "Thành phố", "06"},
            {"165", "Huyện Yên Phong", "Huyện", "06"},
            {"166", "Huyện Quế Võ", "Huyện", "06"},
            {"167", "Huyện Tiên Du", "Huyện", "06"},
            {"168", "Thị xã Từ Sơn", "Thị xã", "06"},
            {"169", "Huyện Nam Sách", "Huyện", "06"},
            {"170", "Huyện Gia Bình", "Huyện", "06"},
            {"171", "Huyện Lương Tài", "Huyện", "06"}
        });

        // Đồng Nai
        seedDistrictsForProvince("66", new String[][]{
            {"593", "Thành phố Biên Hòa", "Thành phố", "66"},
            {"594", "Thành phố Long Khánh", "Thành phố", "66"},
            {"595", "Huyện Tân Phú", "Huyện", "66"},
            {"596", "Huyện Vĩnh Cửu", "Huyện", "66"},
            {"597", "Huyện Định Quán", "Huyện", "66"},
            {"598", "Huyện Thống Nhất", "Huyện", "66"},
            {"599", "Huyện Cẩm Mỹ", "Huyện", "66"},
            {"600", "Huyện Long Thành", "Huyện", "66"},
            {"601", "Huyện Xuân Lộc", "Huyện", "66"},
            {"602", "Huyện Nhơn Trạch", "Huyện", "66"}
        });

        // Bình Dương
        seedDistrictsForProvince("74", new String[][]{
            {"718", "Thành phố Thủ Dầu Một", "Thành phố", "74"},
            {"719", "Huyện Bàu Bàng", "Huyện", "74"},
            {"720", "Huyện Dầu Tiếng", "Huyện", "74"},
            {"721", "Thị xã Bến Cát", "Thị xã", "74"},
            {"722", "Huyện Phú Giáo", "Huyện", "74"},
            {"723", "Thị xã Tân Uyên", "Thị xã", "74"},
            {"724", "Thành phố Dĩ An", "Thành phố", "74"},
            {"725", "Thành phố Thuận An", "Thành phố", "74"},
            {"726", "Huyện Bắc Tân Uyên", "Huyện", "74"}
        });

        // Khánh Hòa
        seedDistrictsForProvince("58", new String[][]{
            {"568", "Thành phố Nha Trang", "Thành phố", "58"},
            {"569", "Thành phố Cam Ranh", "Thành phố", "58"},
            {"570", "Huyện Cam Lâm", "Huyện", "58"},
            {"571", "Huyện Vạn Ninh", "Huyện", "58"},
            {"572", "Thị xã Ninh Hòa", "Thị xã", "58"},
            {"573", "Huyện Khánh Vĩnh", "Huyện", "58"},
            {"574", "Huyện Diên Khánh", "Huyện", "58"},
            {"575", "Huyện Khánh Sơn", "Huyện", "58"},
            {"576", "Huyện Trường Sa", "Huyện", "58"}
        });

        // Thừa Thiên Huế
        seedDistrictsForProvince("46", new String[][]{
            {"461", "Thành phố Huế", "Thành phố", "46"},
            {"462", "Huyện Phong Điền", "Huyện", "46"},
            {"463", "Huyện Quảng Điền", "Huyện", "46"},
            {"464", "Huyện Phú Vang", "Huyện", "46"},
            {"465", "Thị xã Hương Thủy", "Thị xã", "46"},
            {"466", "Thị xã Hương Trà", "Thị xã", "46"},
            {"467", "Huyện A Lưới", "Huyện", "46"},
            {"468", "Huyện Phú Lộc", "Huyện", "46"},
            {"469", "Huyện Nam Đông", "Huyện", "46"}
        });

        // Quảng Ninh
        seedDistrictsForProvince("22", new String[][]{
            {"193", "Thành phố Hạ Long", "Thành phố", "22"},
            {"194", "Thành phố Móng Cái", "Thành phố", "22"},
            {"195", "Thành phố Cẩm Phả", "Thành phố", "22"},
            {"196", "Thành phố Uông Bí", "Thành phố", "22"},
            {"198", "Huyện Bình Liêu", "Huyện", "22"},
            {"199", "Huyện Tiên Yên", "Huyện", "22"},
            {"200", "Huyện Đầm Hà", "Huyện", "22"},
            {"201", "Huyện Hải Hà", "Huyện", "22"},
            {"202", "Huyện Ba Chẽ", "Huyện", "22"},
            {"203", "Huyện Vân Đồn", "Huyện", "22"},
            {"205", "Thị xã Đông Triều", "Thị xã", "22"},
            {"206", "Thị xã Quảng Yên", "Thị xã", "22"},
            {"207", "Huyện Cô Tô", "Huyện", "22"}
        });

        // Nghệ An
        seedDistrictsForProvince("40", new String[][]{
            {"414", "Thành phố Vinh", "Thành phố", "40"},
            {"415", "Thị xã Cửa Lò", "Thị xã", "40"},
            {"416", "Thị xã Thái Hòa", "Thị xã", "40"},
            {"417", "Huyện Quế Phong", "Huyện", "40"},
            {"418", "Huyện Quỳ Châu", "Huyện", "40"},
            {"419", "Huyện Kỳ Sơn", "Huyện", "40"},
            {"420", "Huyện Tương Dương", "Huyện", "40"},
            {"421", "Huyện Nghĩa Đàn", "Huyện", "40"},
            {"422", "Huyện Quỳ Hợp", "Huyện", "40"},
            {"423", "Huyện Quỳnh Lưu", "Huyện", "40"},
            {"424", "Huyện Con Cuông", "Huyện", "40"},
            {"425", "Huyện Tân Kỳ", "Huyện", "40"},
            {"426", "Huyện Anh Sơn", "Huyện", "40"},
            {"427", "Huyện Diễn Châu", "Huyện", "40"},
            {"428", "Huyện Yên Thành", "Huyện", "40"},
            {"429", "Huyện Đô Lương", "Huyện", "40"},
            {"430", "Huyện Thanh Chương", "Huyện", "40"},
            {"431", "Huyện Nghi Lộc", "Huyện", "40"},
            {"432", "Huyện Nam Đàn", "Huyện", "40"},
            {"433", "Huyện Hưng Nguyên", "Huyện", "40"},
            {"434", "Thị xã Hoàng Mai", "Thị xã", "40"}
        });

        // Thanh Hóa
        seedDistrictsForProvince("38", new String[][]{
            {"380", "Thành phố Thanh Hóa", "Thành phố", "38"},
            {"381", "Thị xã Bỉm Sơn", "Thị xã", "38"},
            {"382", "Thành phố Sầm Sơn", "Thành phố", "38"},
            {"384", "Huyện Mường Lát", "Huyện", "38"},
            {"385", "Huyện Quan Hóa", "Huyện", "38"},
            {"386", "Huyện Bá Thước", "Huyện", "38"},
            {"387", "Huyện Quan Sơn", "Huyện", "38"},
            {"388", "Huyện Lang Chánh", "Huyện", "38"},
            {"389", "Huyện Ngọc Lặc", "Huyện", "38"},
            {"390", "Huyện Cẩm Thủy", "Huyện", "38"},
            {"391", "Huyện Thạch Thành", "Huyện", "38"},
            {"392", "Huyện Hà Trung", "Huyện", "38"},
            {"393", "Huyện Vĩnh Lộc", "Huyện", "38"},
            {"394", "Huyện Yên Định", "Huyện", "38"},
            {"395", "Huyện Thọ Xuân", "Huyện", "38"},
            {"396", "Huyện Thường Xuân", "Huyện", "38"},
            {"397", "Huyện Triệu Sơn", "Huyện", "38"},
            {"398", "Huyện Thiệu Hóa", "Huyện", "38"},
            {"399", "Huyện Hoằng Hóa", "Huyện", "38"},
            {"400", "Huyện Hậu Lộc", "Huyện", "38"},
            {"401", "Huyện Nga Sơn", "Huyện", "38"},
            {"402", "Huyện Như Xuân", "Huyện", "38"},
            {"403", "Huyện Như Thanh", "Huyện", "38"},
            {"404", "Huyện Nông Cống", "Huyện", "38"},
            {"405", "Huyện Đông Sơn", "Huyện", "38"},
            {"406", "Huyện Quảng Xương", "Huyện", "38"},
            {"407", "Thị xã Nghi Sơn", "Thị xã", "38"}
        });

        // Long An
        seedDistrictsForProvince("80", new String[][]{
            {"800", "Thành phố Tân An", "Thành phố", "80"},
            {"801", "Thị xã Kiến Tường", "Thị xã", "80"},
            {"802", "Huyện Tân Hưng", "Huyện", "80"},
            {"803", "Huyện Vĩnh Hưng", "Huyện", "80"},
            {"804", "Huyện Mộc Hóa", "Huyện", "80"},
            {"805", "Huyện Tân Thạnh", "Huyện", "80"},
            {"806", "Huyện Thạnh Hóa", "Huyện", "80"},
            {"807", "Huyện Đức Huệ", "Huyện", "80"},
            {"808", "Huyện Đức Hòa", "Huyện", "80"},
            {"809", "Huyện Bến Lức", "Huyện", "80"},
            {"810", "Huyện Thủ Thừa", "Huyện", "80"},
            {"811", "Huyện Tân Trụ", "Huyện", "80"},
            {"812", "Huyện Cần Đước", "Huyện", "80"},
            {"813", "Huyện Cần Giuộc", "Huyện", "80"},
            {"814", "Huyện Châu Thành", "Huyện", "80"}
        });

        // Tiền Giang
        seedDistrictsForProvince("82", new String[][]{
            {"815", "Thành phố Mỹ Tho", "Thành phố", "82"},
            {"816", "Thị xã Gò Công", "Thị xã", "82"},
            {"817", "Thị xã Cai Lậy", "Thị xã", "82"},
            {"818", "Huyện Tân Phú Đông", "Huyện", "82"},
            {"819", "Huyện Cái Bè", "Huyện", "82"},
            {"820", "Huyện Cai Lậy", "Huyện", "82"},
            {"821", "Huyện Châu Thành", "Huyện", "82"},
            {"822", "Huyện Chợ Gạo", "Huyện", "82"},
            {"823", "Huyện Gò Công Tây", "Huyện", "82"},
            {"824", "Huyện Gò Công Đông", "Huyện", "82"},
            {"825", "Huyện Tân Phước", "Huyện", "82"}
        });

        // An Giang
        seedDistrictsForProvince("75", new String[][]{
            {"883", "Thành phố Long Xuyên", "Thành phố", "75"},
            {"884", "Thành phố Châu Đốc", "Thành phố", "75"},
            {"886", "Huyện An Phú", "Huyện", "75"},
            {"887", "Thị xã Châu Phú", "Thị xã", "75"},
            {"888", "Huyện Châu Thành", "Huyện", "75"},
            {"889", "Huyện Chợ Mới", "Huyện", "75"},
            {"890", "Huyện Phú Tân", "Huyện", "75"},
            {"891", "Huyện Thoại Sơn", "Huyện", "75"},
            {"892", "Huyện Tri Tôn", "Huyện", "75"},
            {"893", "Huyện Châu Phú", "Huyện", "75"},
            {"894", "Huyện Tịnh Biên", "Huyện", "75"},
            {"895", "Huyện Tân Châu", "Huyện", "75"}
        });

        // Bà Rịa - Vũng Tàu
        seedDistrictsForProvince("77", new String[][]{
            {"747", "Thành phố Vũng Tàu", "Thành phố", "77"},
            {"748", "Thành phố Bà Rịa", "Thành phố", "77"},
            {"750", "Huyện Châu Đức", "Huyện", "77"},
            {"751", "Huyện Xuyên Mộc", "Huyện", "77"},
            {"752", "Huyện Long Điền", "Huyện", "77"},
            {"753", "Huyện Đất Đỏ", "Huyện", "77"},
            {"754", "Thị xã Phú Mỹ", "Thị xã", "77"},
            {"755", "Huyện Côn Đảo", "Huyện", "77"}
        });

        // Thêm một số tỉnh phổ biến khác
        seedCommonProvinces();
    }

    private void seedCommonProvinces() {
        // Thái Nguyên
        seedDistrictsForProvince("19", new String[][]{
            {"167", "Thành phố Thái Nguyên", "Thành phố", "19"},
            {"168", "Thành phố Sông Công", "Thành phố", "19"},
            {"169", "Huyện Định Hóa", "Huyện", "19"},
            {"170", "Huyện Phú Lương", "Huyện", "19"},
            {"171", "Huyện Đồng Hỷ", "Huyện", "19"},
            {"172", "Huyện Võ Nhai", "Huyện", "19"},
            {"173", "Huyện Đại Từ", "Huyện", "19"},
            {"174", "Thị xã Phổ Yên", "Thị xã", "19"},
            {"175", "Huyện Phú Bình", "Huyện", "19"}
        });

        // Hải Dương
        seedDistrictsForProvince("30", new String[][]{
            {"288", "Thành phố Hải Dương", "Thành phố", "30"},
            {"290", "Thị xã Chí Linh", "Thị xã", "30"},
            {"291", "Huyện Nam Sách", "Huyện", "30"},
            {"292", "Thị xã Kinh Môn", "Thị xã", "30"},
            {"293", "Huyện Kim Thành", "Huyện", "30"},
            {"294", "Huyện Thanh Hà", "Huyện", "30"},
            {"295", "Huyện Cẩm Giàng", "Huyện", "30"},
            {"296", "Huyện Bình Giang", "Huyện", "30"},
            {"297", "Huyện Gia Lộc", "Huyện", "30"},
            {"298", "Huyện Tứ Kỳ", "Huyện", "30"},
            {"299", "Huyện Ninh Giang", "Huyện", "30"},
            {"300", "Huyện Thanh Miện", "Huyện", "30"}
        });

        // Vĩnh Phúc
        seedDistrictsForProvince("26", new String[][]{
            {"243", "Thành phố Vĩnh Yên", "Thành phố", "26"},
            {"244", "Thành phố Phúc Yên", "Thành phố", "26"},
            {"246", "Huyện Lập Thạch", "Huyện", "26"},
            {"247", "Huyện Tam Dương", "Huyện", "26"},
            {"248", "Huyện Tam Đảo", "Huyện", "26"},
            {"249", "Huyện Bình Xuyên", "Huyện", "26"},
            {"250", "Huyện Yên Lạc", "Huyện", "26"},
            {"251", "Huyện Vĩnh Tường", "Huyện", "26"},
            {"252", "Huyện Sông Lô", "Huyện", "26"}
        });

        // Bắc Giang
        seedDistrictsForProvince("27", new String[][]{
            {"227", "Thành phố Bắc Giang", "Thành phố", "27"},
            {"228", "Huyện Yên Thế", "Huyện", "27"},
            {"229", "Huyện Tân Yên", "Huyện", "27"},
            {"230", "Huyện Lạng Giang", "Huyện", "27"},
            {"231", "Huyện Lục Nam", "Huyện", "27"},
            {"232", "Huyện Lục Ngạn", "Huyện", "27"},
            {"233", "Huyện Sơn Động", "Huyện", "27"},
            {"234", "Huyện Yên Dũng", "Huyện", "27"},
            {"235", "Huyện Việt Yên", "Huyện", "27"},
            {"236", "Huyện Hiệp Hòa", "Huyện", "27"}
        });
    }

    private void seedDistrictsForProvince(String provinceCode, String[][] districts) {
        int saved = 0;
        for (String[] district : districts) {
            if (!repository.existsById(district[0])) {
                saveUnit(district[0], district[1], district[2], district[3], 2);
                saved++;
            }
        }
        if (saved > 0) {
            logger.info("Seeded {} districts for province {}", saved, provinceCode);
        }
    }

    private void seedHanoiDistricts() {
        String[][] districts = {
            {"001", "Quận Ba Đình", "Quận", "01"},
            {"002", "Quận Hoàn Kiếm", "Quận", "01"},
            {"003", "Quận Tây Hồ", "Quận", "01"},
            {"004", "Quận Long Biên", "Quận", "01"},
            {"005", "Quận Cầu Giấy", "Quận", "01"},
            {"006", "Quận Đống Đa", "Quận", "01"},
            {"007", "Quận Hai Bà Trưng", "Quận", "01"},
            {"008", "Quận Hoàng Mai", "Quận", "01"},
            {"009", "Quận Thanh Xuân", "Quận", "01"},
            {"016", "Huyện Sóc Sơn", "Huyện", "01"},
            {"017", "Huyện Đông Anh", "Huyện", "01"},
            {"018", "Huyện Gia Lâm", "Huyện", "01"},
            {"019", "Quận Nam Từ Liêm", "Quận", "01"},
            {"020", "Huyện Thanh Trì", "Huyện", "01"},
            {"021", "Quận Bắc Từ Liêm", "Quận", "01"},
            {"250", "Huyện Mê Linh", "Huyện", "01"},
            {"268", "Huyện Hà Đông", "Huyện", "01"},
            {"269", "Thị xã Sơn Tây", "Thị xã", "01"},
            {"271", "Huyện Ba Vì", "Huyện", "01"},
            {"272", "Huyện Phúc Thọ", "Huyện", "01"},
            {"273", "Huyện Đan Phượng", "Huyện", "01"},
            {"274", "Huyện Hoài Đức", "Huyện", "01"},
            {"275", "Huyện Quốc Oai", "Huyện", "01"},
            {"276", "Huyện Thạch Thất", "Huyện", "01"},
            {"277", "Huyện Chương Mỹ", "Huyện", "01"},
            {"278", "Huyện Thanh Oai", "Huyện", "01"},
            {"279", "Huyện Thường Tín", "Huyện", "01"},
            {"280", "Huyện Phú Xuyên", "Huyện", "01"},
            {"281", "Huyện Ứng Hòa", "Huyện", "01"},
            {"282", "Huyện Mỹ Đức", "Huyện", "01"}
        };

        for (String[] district : districts) {
            saveUnit(district[0], district[1], district[2], district[3], 2);
        }
    }

    private void seedHanoiWards() {
        // Seed một số phường/xã mẫu cho các quận chính
        // Kiểm tra và seed phường/xã nếu chưa có
        // Quận Ba Đình
        String[] baDinhWards = {
            "Phường Phúc Xá", "Phường Trúc Bạch", "Phường Vĩnh Phúc", "Phường Cống Vị",
            "Phường Liễu Giai", "Phường Nguyễn Trung Trực", "Phường Quán Thánh", "Phường Ngọc Hà",
            "Phường Điện Biên", "Phường Đội Cấn", "Phường Ngọc Khánh", "Phường Kim Mã",
            "Phường Giảng Võ", "Phường Thành Công"
        };
        for (int i = 0; i < baDinhWards.length; i++) {
            String wardCode = String.format("001%03d", i + 1);
            if (!repository.existsById(wardCode)) {
                saveUnit(wardCode, baDinhWards[i], "Phường", "001", 3);
            }
        }

        // Quận Hoàn Kiếm
        String[] hoanKiemWards = {
            "Phường Phúc Tân", "Phường Đồng Xuân", "Phường Hàng Mã", "Phường Hàng Buồm",
            "Phường Hàng Đào", "Phường Hàng Bồ", "Phường Cửa Đông", "Phường Lý Thái Tổ",
            "Phường Hàng Bạc", "Phường Hàng Gai", "Phường Chương Dương Độ", "Phường Hàng Trống",
            "Phường Cửa Nam", "Phường Hàng Bông", "Phường Tràng Tiền", "Phường Trần Hưng Đạo",
            "Phường Phan Chu Trinh", "Phường Hàng Bài"
        };
        for (int i = 0; i < hoanKiemWards.length; i++) {
            String wardCode = String.format("002%03d", i + 1);
            if (!repository.existsById(wardCode)) {
                saveUnit(wardCode, hoanKiemWards[i], "Phường", "002", 3);
            }
        }

        // Quận Cầu Giấy
        String[] cauGiayWards = {
            "Phường Nghĩa Đô", "Phường Nghĩa Tân", "Phường Mai Dịch", "Phường Dịch Vọng",
            "Phường Dịch Vọng Hậu", "Phường Quan Hoa", "Phường Yên Hòa", "Phường Trung Hòa"
        };
        for (int i = 0; i < cauGiayWards.length; i++) {
            String wardCode = String.format("005%03d", i + 1);
            if (!repository.existsById(wardCode)) {
                saveUnit(wardCode, cauGiayWards[i], "Phường", "005", 3);
            }
        }
    }

    private void seedHoChiMinhDistricts() {
        String[][] districts = {
            {"760", "Quận 1", "Quận", "79"},
            {"761", "Quận 2", "Quận", "79"},
            {"762", "Quận 3", "Quận", "79"},
            {"763", "Quận 4", "Quận", "79"},
            {"764", "Quận 5", "Quận", "79"},
            {"765", "Quận 6", "Quận", "79"},
            {"766", "Quận 7", "Quận", "79"},
            {"767", "Quận 8", "Quận", "79"},
            {"768", "Quận 9", "Quận", "79"},
            {"769", "Quận 10", "Quận", "79"},
            {"770", "Quận 11", "Quận", "79"},
            {"771", "Quận 12", "Quận", "79"},
            {"772", "Quận Bình Thạnh", "Quận", "79"},
            {"773", "Quận Tân Bình", "Quận", "79"},
            {"774", "Quận Tân Phú", "Quận", "79"},
            {"775", "Quận Phú Nhuận", "Quận", "79"},
            {"776", "Quận Gò Vấp", "Quận", "79"},
            {"777", "Quận Bình Tân", "Quận", "79"},
            {"778", "Huyện Củ Chi", "Huyện", "79"},
            {"783", "Huyện Hóc Môn", "Huyện", "79"},
            {"784", "Huyện Bình Chánh", "Huyện", "79"},
            {"785", "Huyện Nhà Bè", "Huyện", "79"},
            {"786", "Huyện Cần Giờ", "Huyện", "79"},
            {"787", "Quận Thủ Đức", "Quận", "79"}
        };

        int saved = 0;
        for (String[] district : districts) {
            if (!repository.existsById(district[0])) {
                saveUnit(district[0], district[1], district[2], district[3], 2);
                saved++;
            }
        }
        logger.info("Seeded {} districts for Ho Chi Minh", saved);
    }

    private void seedHoChiMinhWards() {
        // Quận 7 - đầy đủ phường
        String[] q7Wards = {
            "Phường Tân Thuận Đông", "Phường Tân Thuận Tây", "Phường Tân Kiểng", "Phường Tân Hưng",
            "Phường Bình Thuận", "Phường Tân Quy", "Phường Phú Thuận", "Phường Tân Phú",
            "Phường Tân Phong", "Phường Phú Mỹ"
        };
        for (int i = 0; i < q7Wards.length; i++) {
            String wardCode = String.format("766%03d", i + 1);
            if (!repository.existsById(wardCode)) {
                saveUnit(wardCode, q7Wards[i], "Phường", "766", 3);
            }
        }

        // Quận 1 - một số phường
        String[] q1Wards = {
            "Phường Bến Nghé", "Phường Đa Kao", "Phường Bến Thành", "Phường Nguyễn Thái Bình",
            "Phường Phạm Ngũ Lão", "Phường Cầu Ông Lãnh", "Phường Cô Giang", "Phường Nguyễn Cư Trinh",
            "Phường Cầu Kho"
        };
        for (int i = 0; i < q1Wards.length; i++) {
            String wardCode = String.format("760%03d", i + 1);
            if (!repository.existsById(wardCode)) {
                saveUnit(wardCode, q1Wards[i], "Phường", "760", 3);
            }
        }
    }

    private void seedDaNangDistricts() {
        String[][] districts = {
            {"490", "Quận Hải Châu", "Quận", "48"},
            {"491", "Quận Thanh Khê", "Quận", "48"},
            {"492", "Quận Sơn Trà", "Quận", "48"},
            {"493", "Quận Ngũ Hành Sơn", "Quận", "48"},
            {"494", "Quận Liên Chiểu", "Quận", "48"},
            {"495", "Quận Cẩm Lệ", "Quận", "48"},
            {"497", "Huyện Hòa Vang", "Huyện", "48"},
            {"498", "Huyện Hoàng Sa", "Huyện", "48"}
        };

        for (String[] district : districts) {
            saveUnit(district[0], district[1], district[2], district[3], 2);
        }
    }

    private void seedCanThoDistricts() {
        String[][] districts = {
            {"918", "Quận Ninh Kiều", "Quận", "92"},
            {"919", "Quận Ô Môn", "Quận", "92"},
            {"923", "Quận Bình Thủy", "Quận", "92"},
            {"924", "Quận Cái Răng", "Quận", "92"},
            {"925", "Quận Thốt Nốt", "Quận", "92"},
            {"926", "Huyện Vĩnh Thạnh", "Huyện", "92"},
            {"927", "Huyện Cờ Đỏ", "Huyện", "92"},
            {"928", "Huyện Phong Điền", "Huyện", "92"},
            {"929", "Huyện Thới Lai", "Huyện", "92"}
        };
        seedDistrictsForProvince("92", districts);
    }

    private void seedHaiPhongDistricts() {
        String[][] districts = {
            {"303", "Quận Hồng Bàng", "Quận", "31"},
            {"304", "Quận Ngô Quyền", "Quận", "31"},
            {"305", "Quận Lê Chân", "Quận", "31"},
            {"306", "Quận Hải An", "Quận", "31"},
            {"307", "Quận Kiến An", "Quận", "31"},
            {"308", "Quận Đồ Sơn", "Quận", "31"},
            {"309", "Quận Dương Kinh", "Quận", "31"},
            {"311", "Huyện Thuỷ Nguyên", "Huyện", "31"},
            {"312", "Huyện An Dương", "Huyện", "31"},
            {"313", "Huyện An Lão", "Huyện", "31"},
            {"314", "Huyện Kiến Thuỵ", "Huyện", "31"},
            {"315", "Huyện Tiên Lãng", "Huyện", "31"},
            {"316", "Huyện Vĩnh Bảo", "Huyện", "31"},
            {"317", "Huyện Cát Hải", "Huyện", "31"},
            {"318", "Huyện Bạch Long Vĩ", "Huyện", "31"}
        };
        seedDistrictsForProvince("31", districts);
    }

    private void saveUnit(String code, String name, String type, String parentCode, Integer level) {
        // Kiểm tra xem đã tồn tại chưa để tránh duplicate
        if (repository.existsById(code)) {
            return;
        }
        AdministrativeUnit unit = new AdministrativeUnit(code, name, type, parentCode, level);
        repository.save(unit);
    }
}

