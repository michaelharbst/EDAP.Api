using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EDAP.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddImportLog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ImportLogs",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    JiraProjectKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ImportedStart = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ImportedCompleted = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Message = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ImportLogs", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ImportLogs_JiraProjectKey_ImportedStart",
                table: "ImportLogs",
                columns: new[] { "JiraProjectKey", "ImportedStart" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ImportLogs");
        }
    }
}
