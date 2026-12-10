-- CreateTable
CREATE TABLE "departments" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "departments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ranks" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "is_cadet_or_student" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ranks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vessel_types" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vessel_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applicant_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "is_student" BOOLEAN NOT NULL DEFAULT false,
    "full_name" TEXT NOT NULL,
    "date_of_birth" DATE,
    "nationality" TEXT NOT NULL,
    "languages" TEXT[],
    "city" TEXT,
    "state_or_region" TEXT,
    "country" TEXT,
    "contact_email" TEXT,
    "contact_phone" TEXT,
    "headline" TEXT,
    "department_id" TEXT,
    "rank_id" TEXT,
    "availability_date" DATE,
    "expected_salary_paise" INTEGER,
    "expected_salary_currency" TEXT NOT NULL DEFAULT 'INR',
    "expected_salary_period" TEXT NOT NULL DEFAULT 'MONTHLY',
    "years_of_experience" INTEGER,
    "institute_name" TEXT,
    "course_name" TEXT,
    "expected_graduation_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "applicant_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applicant_profile_vessel_types" (
    "profile_id" TEXT NOT NULL,
    "vessel_type_id" TEXT NOT NULL,

    CONSTRAINT "applicant_profile_vessel_types_pkey" PRIMARY KEY ("profile_id","vessel_type_id")
);

-- CreateTable
CREATE TABLE "sea_services" (
    "id" TEXT NOT NULL,
    "profile_id" TEXT NOT NULL,
    "vessel_name" TEXT NOT NULL,
    "vessel_type_id" TEXT NOT NULL,
    "rank_id" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "from_date" DATE NOT NULL,
    "to_date" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sea_services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "departments_code_key" ON "departments"("code");

-- CreateIndex
CREATE UNIQUE INDEX "departments_name_key" ON "departments"("name");

-- CreateIndex
CREATE INDEX "departments_is_active_sort_order_idx" ON "departments"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "ranks_code_key" ON "ranks"("code");

-- CreateIndex
CREATE UNIQUE INDEX "ranks_name_key" ON "ranks"("name");

-- CreateIndex
CREATE INDEX "ranks_department_id_is_active_sort_order_idx" ON "ranks"("department_id", "is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "vessel_types_code_key" ON "vessel_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "vessel_types_name_key" ON "vessel_types"("name");

-- CreateIndex
CREATE INDEX "vessel_types_is_active_sort_order_idx" ON "vessel_types"("is_active", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "applicant_profiles_user_id_key" ON "applicant_profiles"("user_id");

-- CreateIndex
CREATE INDEX "applicant_profiles_department_id_idx" ON "applicant_profiles"("department_id");

-- CreateIndex
CREATE INDEX "applicant_profiles_rank_id_idx" ON "applicant_profiles"("rank_id");

-- CreateIndex
CREATE INDEX "applicant_profiles_is_student_idx" ON "applicant_profiles"("is_student");

-- CreateIndex
CREATE INDEX "applicant_profiles_nationality_idx" ON "applicant_profiles"("nationality");

-- CreateIndex
CREATE INDEX "applicant_profile_vessel_types_vessel_type_id_idx" ON "applicant_profile_vessel_types"("vessel_type_id");

-- CreateIndex
CREATE INDEX "sea_services_profile_id_from_date_idx" ON "sea_services"("profile_id", "from_date");

-- CreateIndex
CREATE INDEX "sea_services_vessel_type_id_idx" ON "sea_services"("vessel_type_id");

-- CreateIndex
CREATE INDEX "sea_services_rank_id_idx" ON "sea_services"("rank_id");

-- AddForeignKey
ALTER TABLE "ranks" ADD CONSTRAINT "ranks_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applicant_profiles" ADD CONSTRAINT "applicant_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applicant_profiles" ADD CONSTRAINT "applicant_profiles_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applicant_profiles" ADD CONSTRAINT "applicant_profiles_rank_id_fkey" FOREIGN KEY ("rank_id") REFERENCES "ranks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applicant_profile_vessel_types" ADD CONSTRAINT "applicant_profile_vessel_types_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "applicant_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applicant_profile_vessel_types" ADD CONSTRAINT "applicant_profile_vessel_types_vessel_type_id_fkey" FOREIGN KEY ("vessel_type_id") REFERENCES "vessel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sea_services" ADD CONSTRAINT "sea_services_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "applicant_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sea_services" ADD CONSTRAINT "sea_services_vessel_type_id_fkey" FOREIGN KEY ("vessel_type_id") REFERENCES "vessel_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sea_services" ADD CONSTRAINT "sea_services_rank_id_fkey" FOREIGN KEY ("rank_id") REFERENCES "ranks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

