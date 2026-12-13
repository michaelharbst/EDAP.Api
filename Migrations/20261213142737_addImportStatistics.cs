using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EDAP.Api.Migrations
{
    /// <inheritdoc />
    public partial class addImportStatistics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<DateTime>(
                name: "ImportedCompleted",
                table: "ImportLogs",
                type: "datetime2",
                nullable: true,
                oldClrType: typeof(DateTime),
                oldType: "datetime2");

            migrationBuilder.AddColumn<int>(
                name: "MissingCount",
                table: "ImportLogs",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NewCount",
                table: "ImportLogs",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "TotalCount",
                table: "ImportLogs",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UnchangedCount",
                table: "ImportLogs",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "UpdatedCount",
                table: "ImportLogs",
                type: "int",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "MissingCount",
                table: "ImportLogs");

            migrationBuilder.DropColumn(
                name: "NewCount",
                table: "ImportLogs");

            migrationBuilder.DropColumn(
                name: "TotalCount",
                table: "ImportLogs");

            migrationBuilder.DropColumn(
                name: "UnchangedCount",
                table: "ImportLogs");

            migrationBuilder.DropColumn(
                name: "UpdatedCount",
                table: "ImportLogs");

            migrationBuilder.AlterColumn<DateTime>(
                name: "ImportedCompleted",
                table: "ImportLogs",
                type: "datetime2",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified),
                oldClrType: typeof(DateTime),
                oldType: "datetime2",
                oldNullable: true);
        }
    }
}
