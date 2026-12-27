package com.vahanguard.controller;

import com.vahanguard.model.Challan;
import com.vahanguard.model.VehicleRegistry;
import com.vahanguard.repo.ChallanRepository;
import com.vahanguard.repo.VehicleRegistryRepository;
import com.vahanguard.service.PdfService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/v1")
@CrossOrigin(origins = "*")
public class ChallanController {

    private final ChallanRepository challanRepo;
    private final VehicleRegistryRepository vehicleRepo;
    private final PdfService pdfService;

    public ChallanController(ChallanRepository challanRepo, VehicleRegistryRepository vehicleRepo, PdfService pdfService) {
        this.challanRepo = challanRepo;
        this.vehicleRepo = vehicleRepo;
        this.pdfService = pdfService;
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Map.of("status", "ok", "service", "java-spring-boot-challan");
    }

    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String id = body.getOrDefault("username", "");
        String pass = body.getOrDefault("password", "");
        if ("officer".equalsIgnoreCase(id) && "traffic2026".equals(pass)) {
            return ResponseEntity.ok(Map.of(
                    "authenticated", true,
                    "role", "TRAFFIC_OFFICER",
                    "name", "Inspector Shankar M",
                    "token", "vg-officer-session-2026"
            ));
        }
        return ResponseEntity.status(401).body(Map.of("authenticated", false, "message", "Invalid Officer ID or Password"));
    }

    @GetMapping("/challans")
    public Map<String, Object> listChallans() {
        List<Challan> all = challanRepo.findAllByOrderByIssuedAtDesc();
        long unpaidCount = all.stream().filter(c -> "UNPAID".equals(c.getStatus())).count();
        long repeatCount = all.stream().filter(Challan::isRepeatOffender).count();
        long disputedCount = all.stream().filter(c -> "PENDING".equals(c.getDisputeStatus())).count();
        int collectedRevenue = all.stream().filter(c -> "PAID".equals(c.getStatus())).mapToInt(Challan::getFineAmount).sum();
        int pendingRevenue = all.stream().filter(c -> "UNPAID".equals(c.getStatus())).mapToInt(Challan::getFineAmount).sum();

        Map<String, Long> byViolation = new LinkedHashMap<>();
        for (Challan c : all) {
            String key = c.getViolationLabel() != null ? c.getViolationLabel() : "Other";
            byViolation.put(key, byViolation.getOrDefault(key, 0L) + 1L);
        }

        return Map.of(
                "challans", all,
                "stats", Map.of(
                        "total", all.size(),
                        "unpaid", unpaidCount,
                        "paid", all.size() - unpaidCount,
                        "repeatOffenders", repeatCount,
                        "disputed", disputedCount,
                        "collectedRevenue", collectedRevenue,
                        "pendingRevenue", pendingRevenue,
                        "byViolation", byViolation
                )
        );
    }

    @GetMapping("/challans/search")
    public List<Challan> searchChallans(@RequestParam("query") String query) {
        String q = query.trim();
        return challanRepo.findByPlateNumberIgnoreCaseContainingOrChallanNumberIgnoreCaseContainingOrderByIssuedAtDesc(q, q);
    }

    @PostMapping("/challans/issue")
    public Challan issueChallan(@RequestBody Map<String, Object> payload) {
        String plate = String.valueOf(payload.getOrDefault("plateNumber", "TN 33 VG 2026")).toUpperCase().trim();
        VehicleRegistry reg = vehicleRepo.findById(plate).orElseGet(() -> {
            String prefix = plate.length() >= 5 ? plate.substring(0, 5).replace(" ", "-") : "TN-33";
            VehicleRegistry auto = new VehicleRegistry(
                    plate,
                    "Registered Motorist (" + plate + ")",
                    "98000" + (10000 + new Random().nextInt(89999)),
                    "Regional RTO (" + prefix + ")",
                    String.valueOf(payload.getOrDefault("vehicleType", "Two-Wheeler")),
                    String.valueOf(payload.getOrDefault("vehicleType", "Two-Wheeler")) + " Standard"
            );
            return vehicleRepo.save(auto);
        });

        List<Challan> prior = challanRepo.findByPlateNumberIgnoreCaseContainingOrChallanNumberIgnoreCaseContainingOrderByIssuedAtDesc(plate, plate);
        int offenseCount = prior.size() + 1;
        boolean isRepeat = offenseCount >= 2;
        int baseFine = Integer.parseInt(String.valueOf(payload.getOrDefault("fineAmount", 1000)));
        int finalFine = isRepeat ? (int) Math.round(baseFine * 1.5) : baseFine;

        Challan c = new Challan();
        c.setChallanNumber("RP-2026-" + (1000 + new Random().nextInt(9000)));
        c.setPlateNumber(plate);
        c.setOwnerName(reg.getOwnerName());
        c.setOwnerPhone(reg.getPhone());
        c.setRtoOffice(reg.getRtoOffice());
        c.setVehicleModel(String.valueOf(payload.getOrDefault("vehicleMake", reg.getVehicleModel())));
        c.setVehicleColor(String.valueOf(payload.getOrDefault("vehicleColor", "Unknown")));
        c.setViolationCode(String.valueOf(payload.getOrDefault("violationCode", "NO_HELMET")));
        c.setViolationLabel(String.valueOf(payload.getOrDefault("violationLabel", "Riding Without Helmet")));
        c.setLegalSection(String.valueOf(payload.getOrDefault("legalSection", "Sec 129/194D MV Act")));
        c.setFineAmount(finalFine);
        c.setRepeatOffender(isRepeat);
        c.setOffenseCount(offenseCount);
        c.setDisputeStatus("NONE");
        c.setLocation(String.valueOf(payload.getOrDefault("location", "Erode Central Signal")));
        c.setCameraId(String.valueOf(payload.getOrDefault("cameraId", "CAM-04")));
        c.setConfidence(Double.parseDouble(String.valueOf(payload.getOrDefault("confidence", 0.92))));
        c.setStatus("UNPAID");
        c.setIssuedAt(LocalDateTime.now());
        if (payload.get("annotatedImageBase64") != null) {
            c.setEvidenceImageBase64(String.valueOf(payload.get("annotatedImageBase64")));
        }
        return challanRepo.save(c);
    }

    @PostMapping("/challans/{id}/dispute")
    public ResponseEntity<Challan> disputeChallan(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return challanRepo.findById(id)
                .map(c -> {
                    c.setDisputeStatus("PENDING");
                    c.setDisputeReason(body.getOrDefault("reason", "Driver claims helmet/plate mismatch"));
                    return ResponseEntity.ok(challanRepo.save(c));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/challans/{id}/resolve-dispute")
    public ResponseEntity<Challan> resolveDispute(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String action = body.getOrDefault("action", "REJECT");
        return challanRepo.findById(id)
                .map(c -> {
                    if ("APPROVE".equalsIgnoreCase(action)) {
                        c.setDisputeStatus("APPROVED");
                        c.setStatus("DISMISSED");
                        c.setFineAmount(0);
                    } else {
                        c.setDisputeStatus("REJECTED");
                    }
                    return ResponseEntity.ok(challanRepo.save(c));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/challans/{id}/pay")
    public ResponseEntity<Challan> payChallan(@PathVariable Long id) {
        return challanRepo.findById(id)
                .map(c -> {
                    c.setStatus("PAID");
                    c.setPaidAt(LocalDateTime.now());
                    c.setPaymentRef("TXN-VG-" + (100000 + new Random().nextInt(899999)));
                    return ResponseEntity.ok(challanRepo.save(c));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/challans/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id) {
        return challanRepo.findById(id)
                .map(c -> {
                    byte[] pdfBytes = pdfService.generateChallanPdf(c);
                    return ResponseEntity.ok()
                            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + c.getChallanNumber() + ".pdf")
                            .contentType(MediaType.APPLICATION_PDF)
                            .body(pdfBytes);
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
