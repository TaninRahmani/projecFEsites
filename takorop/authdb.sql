-- MySQL dump 10.13  Distrib 8.0.46, for Linux (x86_64)
--
-- Host: localhost    Database: authdb
-- ------------------------------------------------------
-- Server version	8.0.46-0ubuntu0.24.04.2

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `daily_codes`
--

DROP TABLE IF EXISTS `daily_codes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `daily_codes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(9) NOT NULL,
  `period_start` datetime NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_period` (`period_start`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `daily_codes`
--

LOCK TABLES `daily_codes` WRITE;
/*!40000 ALTER TABLE `daily_codes` DISABLE KEYS */;
INSERT INTO `daily_codes` VALUES (1,'vVJPY3xYg','2026-06-08 15:57:00','2026-06-08 15:57:00'),(2,'N1pZHuinF','2026-06-09 16:44:25','2026-06-09 16:44:25'),(3,'MXF7Cve9e','2026-06-10 16:45:11','2026-06-10 16:45:11'),(4,'uc91X1kUC','2026-06-11 16:45:13','2026-06-11 16:45:13'),(5,'OSYeKD6rC','2026-06-12 16:45:13','2026-06-12 16:45:13'),(6,'X08rU3unq','2026-06-13 16:45:14','2026-06-13 16:45:14'),(7,'8Up1AdYuj','2026-06-14 16:45:37','2026-06-14 16:45:37'),(8,'QlBYnWY3G','2026-06-15 16:45:38','2026-06-15 16:45:38'),(9,'W9qpR4Afn','2026-06-16 16:45:39','2026-06-16 16:45:39'),(10,'Quo7vg2hM','2026-06-17 16:45:40','2026-06-17 16:45:40'),(11,'UYiLu4rVw','2026-06-18 16:45:40','2026-06-18 16:45:40'),(12,'UXWCBEAaQ','2026-06-19 16:45:41','2026-06-19 16:45:41'),(13,'P4CXusmE5','2026-06-20 16:45:42','2026-06-20 16:45:42'),(14,'SP6BvBpws','2026-06-21 16:45:43','2026-06-21 16:45:43'),(15,'QBHFctCmk','2026-06-22 16:45:44','2026-06-22 16:45:44'),(16,'ALqEVXs0d','2026-06-23 16:45:45','2026-06-23 16:45:45'),(17,'EK9cFuiI3','2026-06-24 16:45:46','2026-06-24 16:45:46'),(18,'ZWzCNglMM','2026-06-25 16:45:47','2026-06-25 16:45:47'),(19,'tALUvOHYt','2026-06-26 16:45:48','2026-06-26 16:45:48'),(20,'UwwuhKVxu','2026-06-27 16:45:50','2026-06-27 16:45:50'),(21,'ts6SqLlGC','2026-06-28 16:45:51','2026-06-28 16:45:51'),(22,'3WWJS8ojd','2026-06-29 16:45:52','2026-06-29 16:45:52'),(23,'YptN5lMGn','2026-06-30 16:45:53','2026-06-30 16:45:53'),(24,'jzNfBniOq','2026-07-01 16:45:54','2026-07-01 16:45:54');
/*!40000 ALTER TABLE `daily_codes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `pending_deposits`
--

DROP TABLE IF EXISTS `pending_deposits`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pending_deposits` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `invoice_iid` varchar(32) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `status` varchar(32) NOT NULL DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pending_invoice` (`invoice_iid`),
  KEY `idx_pending_user` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `pending_deposits`
--

LOCK TABLES `pending_deposits` WRITE;
/*!40000 ALTER TABLE `pending_deposits` DISABLE KEYS */;
INSERT INTO `pending_deposits` VALUES (1,22,'4758321273',500.00,'pending','2026-06-08 16:37:10'),(2,22,'5880302338',100.00,'pending','2026-06-08 16:37:33'),(3,22,'5880302338',100.00,'pending','2026-06-08 16:40:32'),(4,23,'4758321273',500.00,'pending','2026-06-08 16:58:48'),(5,23,'5880302338',100.00,'pending','2026-06-08 16:59:27'),(6,22,'4758321273',500.00,'pending','2026-06-08 17:20:45'),(7,23,'5880302338',100.00,'pending','2026-06-08 17:21:40'),(8,22,'5880302338',100.00,'pending','2026-06-08 17:21:47'),(9,23,'4758321273',500.00,'pending','2026-06-10 10:25:22'),(10,22,'5880302338',100.00,'pending','2026-06-10 10:25:38'),(11,22,'4758321273',500.00,'pending','2026-06-10 10:25:49'),(12,30,'5880302338',100.00,'pending','2026-06-10 16:07:45'),(13,28,'5880302338',100.00,'pending','2026-06-13 12:55:26'),(14,28,'4758321273',500.00,'pending','2026-06-13 13:00:20'),(15,28,'5880302338',100.00,'pending','2026-06-13 13:17:10'),(16,29,'5880302338',100.00,'pending','2026-06-13 13:41:44'),(17,29,'5880302338',100.00,'pending','2026-06-13 13:44:13'),(18,29,'4758321273',500.00,'pending','2026-06-13 13:44:39'),(19,29,'5921016536',500.00,'pending','2026-06-14 12:51:09'),(20,29,'5921016536',500.00,'pending','2026-06-14 15:40:46'),(21,29,'5158719932',100.00,'pending','2026-06-22 09:40:29'),(22,29,'5158719932',100.00,'pending','2026-06-27 02:29:41'),(23,29,'5921016536',500.00,'pending','2026-06-27 02:31:06');
/*!40000 ALTER TABLE `pending_deposits` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `processed_payments`
--

DROP TABLE IF EXISTS `processed_payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `processed_payments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `payment_id` varchar(128) NOT NULL,
  `user_id` int NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payment_id` (`payment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `processed_payments`
--

LOCK TABLES `processed_payments` WRITE;
/*!40000 ALTER TABLE `processed_payments` DISABLE KEYS */;
/*!40000 ALTER TABLE `processed_payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `referral_rewards`
--

DROP TABLE IF EXISTS `referral_rewards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `referral_rewards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `referrer_id` int NOT NULL,
  `referred_id` int NOT NULL,
  `deposit_amount` decimal(12,2) NOT NULL,
  `referrer_bonus` decimal(12,2) NOT NULL,
  `referred_bonus` decimal(12,2) NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_referrer_referred` (`referrer_id`,`referred_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `referral_rewards`
--

LOCK TABLES `referral_rewards` WRITE;
/*!40000 ALTER TABLE `referral_rewards` DISABLE KEYS */;
/*!40000 ALTER TABLE `referral_rewards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `signal_redemptions`
--

DROP TABLE IF EXISTS `signal_redemptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `signal_redemptions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `daily_code_id` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_user_daily` (`user_id`,`daily_code_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `signal_redemptions`
--

LOCK TABLES `signal_redemptions` WRITE;
/*!40000 ALTER TABLE `signal_redemptions` DISABLE KEYS */;
INSERT INTO `signal_redemptions` VALUES (1,28,5,'2026-06-12 16:45:46');
/*!40000 ALTER TABLE `signal_redemptions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(255) NOT NULL,
  `idNumber` varchar(100) NOT NULL,
  `gender` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `balance` decimal(20,8) DEFAULT '0.00000000',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `reference_code` varchar(6) DEFAULT NULL,
  `referred_by` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `reference_code` (`reference_code`)
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (28,'Test','test@test.com','Id','Gen','$2b$10$6iW1zgKpEyzDV.Uzd420b.oAARoYF3dPF/ghNgK/ll98XosK.52r.',100.50000000,'2026-06-10 12:48:34','230726',NULL),(29,'Fazlullah ','fazlullahelyasi095@gmail.com','232323','Male','$2b$10$uZh5COtiHpTAq8mlvlXdM..FB9TIvN2JuE46zc7i439auCK/kGqHa',0.00000000,'2026-06-10 14:52:07','367340',NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-07-02 14:07:06
