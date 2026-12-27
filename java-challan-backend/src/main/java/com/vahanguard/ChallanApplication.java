package com.vahanguard;

import com.vahanguard.model.Challan;
import com.vahanguard.model.VehicleRegistry;
import com.vahanguard.repo.ChallanRepository;
import com.vahanguard.repo.VehicleRegistryRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.time.LocalDateTime;

@SpringBootApplication
public class ChallanApplication {
    public static void main(String[] args) {
        SpringApplication.run(ChallanApplication.class, args);
    }

    @Bean
    CommandLineRunner seedData(VehicleRegistryRepository vehicleRepo, ChallanRepository challanRepo) {
        return args -> {
            if (vehicleRepo.count() == 0) {
                vehicleRepo.save(new VehicleRegistry("TN 33 AB 1234", "Karthik Raja S", "9876543210", "Erode RTO (TN-33)", "Two-Wheeler", "Honda Activa 6G"));
                vehicleRepo.save(new VehicleRegistry("TN 56 BZ 8899", "Priya Dharshini", "9842212345", "Perundurai RTO (TN-56)", "Car", "Hyundai i20 Sportz"));
                vehicleRepo.save(new VehicleRegistry("TN 38 CK 4455", "Arun Kumar M", "9789056789", "Coimbatore North RTO (TN-38)", "Two-Wheeler", "TVS Apache RTR 160"));
                vehicleRepo.save(new VehicleRegistry("TN 36 GH 7721", "Senthil Nathan", "9943212345", "Gobichettipalayam RTO (TN-36)", "Two-Wheeler", "Royal Enfield Classic 350"));
            }

            if (challanRepo.count() == 0) {
                Challan c1 = new Challan();
                c1.setChallanNumber("RP-2026-1001");
                c1.setPlateNumber("TN 33 AB 1234");
                c1.setOwnerName("Karthik Raja S");
                c1.setOwnerPhone("9876543210");
                c1.setRtoOffice("Erode RTO (TN-33)");
                c1.setVehicleModel("Honda Activa 6G");
                c1.setViolationCode("NO_HELMET");
                c1.setViolationLabel("Riding Without Helmet");
                c1.setLegalSection("Sec 129/194D MV Act");
                c1.setFineAmount(1000);
                c1.setLocation("Perundurai Road — GH Roundabout, Erode");
                c1.setCameraId("CAM-ERD-02");
                c1.setConfidence(0.96);
                c1.setStatus("UNPAID");
                c1.setDisputeStatus("NONE");
                c1.setIssuedAt(LocalDateTime.now().minusHours(5));
                challanRepo.save(c1);

                Challan c2 = new Challan();
                c2.setChallanNumber("RP-2026-1002");
                c2.setPlateNumber("TN 56 BZ 8899");
                c2.setOwnerName("Priya Dharshini");
                c2.setOwnerPhone("9842212345");
                c2.setRtoOffice("Perundurai RTO (TN-56)");
                c2.setVehicleModel("Hyundai i20 Sportz");
                c2.setViolationCode("OVERSPEEDING");
                c2.setViolationLabel("Over Speeding (NH-544)");
                c2.setLegalSection("Sec 183 MV Act");
                c2.setFineAmount(2000);
                c2.setLocation("Chithode – Perundurai NH-544 Corridor");
                c2.setCameraId("CAM-NH544-05");
                c2.setConfidence(0.94);
                c2.setStatus("PAID");
                c2.setDisputeStatus("NONE");
                c2.setPaymentRef("TXN-RP-884210");
                c2.setIssuedAt(LocalDateTime.now().minusDays(1));
                c2.setPaidAt(LocalDateTime.now().minusHours(12));
                challanRepo.save(c2);
            }
        };
    }
}
